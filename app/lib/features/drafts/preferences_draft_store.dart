import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

import '../../services/photo_service.dart';
import 'draft_record.dart';
import 'draft_store.dart';

/// Browser storage for the web build, where there is no app file system.
///
/// One preferences entry per record and per photo, mirroring [JsonDraftStore]:
/// photo keys start with the report id so [delete] also removes superseded
/// captures. Browser quotas are small (about 5 MB on Safari, and base64 adds a
/// third), so a write that does not fit throws [DraftStorageFullException];
/// callers already treat any store error as "draft not saved".
class PreferencesDraftStore implements DraftStore {
  PreferencesDraftStore({
    required this._preferences,
    this.folderName = 'drafts',
  });

  final SharedPreferences _preferences;
  final String folderName;
  Future<void> _pending = Future<void>.value();

  String get _recordPrefix => 'aldia.$folderName.record.';
  String get _photoPrefix => 'aldia.$folderName.photo.';

  Future<T> _serial<T>(Future<T> Function() operation) {
    final result = _pending.then((_) => operation());
    _pending = result.then<void>((_) {}, onError: (Object _, StackTrace _) {});
    return result;
  }

  String _safe(String id) {
    if (!RegExp(r'^[a-zA-Z0-9_-]+$').hasMatch(id)) {
      throw ArgumentError.value(id, 'id');
    }
    return id;
  }

  Future<void> _write(String key, String value) async {
    final bool stored;
    try {
      stored = await _preferences.setString(key, value);
    } catch (error) {
      throw DraftStorageFullException(error);
    }
    if (!stored) throw const DraftStorageFullException();
  }

  @override
  Future<List<DraftRecord>> loadAll() => _serial(() async {
    final records = <DraftRecord>[];
    for (final key in _preferences.getKeys()) {
      if (!key.startsWith(_recordPrefix)) continue;
      final raw = _preferences.getString(key);
      if (raw == null) continue;
      try {
        records.add(
          DraftRecord.fromJson(jsonDecode(raw) as Map<String, Object?>),
        );
      } on FormatException {
        // Keep damaged entries untouched; other valid drafts remain available.
      } on TypeError {
        // A partial or incompatible record must not hide the other reports.
      }
    }
    records.sort((a, b) => b.createdAt.compareTo(a.createdAt));
    return List.unmodifiable(records);
  });

  @override
  Future<void> save(DraftRecord draft) => _serial(
    () =>
        _write('$_recordPrefix${_safe(draft.id)}', jsonEncode(draft.toJson())),
  );

  @override
  Future<void> delete(String id) => _serial(() async {
    final safeId = _safe(id);
    await _preferences.remove('$_recordPrefix$safeId');
    final photos = _preferences.getKeys().where(
      (key) => key.startsWith('$_photoPrefix${safeId}_'),
    );
    for (final key in photos.toList()) {
      await _preferences.remove(key);
    }
  });

  @override
  Future<String> storePhoto(String id, CapturedPhoto photo) =>
      _serial(() async {
        final key =
            '$_photoPrefix${_safe(id)}_'
            '${photo.capturedAt.microsecondsSinceEpoch}';
        await _write(key, base64Encode(photo.bytes));
        return key;
      });

  @override
  Future<CapturedPhoto?> readPhoto(DraftRecord draft) async {
    final key = draft.photoPath;
    final capturedAt = draft.capturedAt;
    if (key == null || capturedAt == null) return null;
    final encoded = _preferences.getString(key);
    if (encoded == null) return null;
    try {
      final bytes = base64Decode(encoded);
      if (bytes.isEmpty) return null;
      return CapturedPhoto(
        bytes: bytes,
        filename: '${key.substring(key.lastIndexOf('.') + 1)}.jpg',
        capturedAt: capturedAt,
      );
    } on FormatException {
      return null;
    }
  }
}

class DraftStorageFullException implements Exception {
  const DraftStorageFullException([this.cause]);
  final Object? cause;
  @override
  String toString() => 'Browser storage is full: $cause';
}
