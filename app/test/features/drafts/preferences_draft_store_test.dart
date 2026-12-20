import 'dart:typed_data';

import 'package:aldia_app/features/drafts/draft_record.dart';
import 'package:aldia_app/features/drafts/preferences_draft_store.dart';
import 'package:aldia_app/services/photo_service.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:latlong2/latlong.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  late SharedPreferences preferences;
  late PreferencesDraftStore drafts;
  late PreferencesDraftStore outbox;

  final capturedAt = DateTime.utc(2026, 12, 19);
  CapturedPhoto photo(List<int> bytes) => CapturedPhoto(
    bytes: Uint8List.fromList(bytes),
    filename: 'camera.jpg',
    capturedAt: capturedAt,
  );
  DraftRecord draft(String id, {DateTime? createdAt, String? photoPath}) =>
      DraftRecord(
        id: id,
        step: 'review',
        position: const LatLng(14.6, -90.5),
        createdAt: createdAt ?? capturedAt,
        categoryId: 'pothole',
        photoPath: photoPath,
        capturedAt: photoPath == null ? null : capturedAt,
        note: 'Detalle',
      );

  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    preferences = await SharedPreferences.getInstance();
    drafts = PreferencesDraftStore(preferences: preferences);
    outbox = PreferencesDraftStore(
      preferences: preferences,
      folderName: 'outbox',
    );
  });

  test('round trip keeps fields and photo bytes across instances', () async {
    final path = await drafts.storePhoto('stable-key', photo([1, 2, 3]));
    final saved = draft('stable-key', photoPath: path);
    await drafts.save(saved);

    final reopened = PreferencesDraftStore(preferences: preferences);
    final restored = (await reopened.loadAll()).single;
    expect(restored.toJson(), saved.toJson());
    final restoredPhoto = await reopened.readPhoto(restored);
    expect(restoredPhoto!.bytes, [1, 2, 3]);
    expect(restoredPhoto.capturedAt, capturedAt);
  });

  test('drafts and outbox do not see each other', () async {
    await drafts.save(draft('one'));
    await outbox.save(draft('two'));
    expect((await drafts.loadAll()).map((d) => d.id), ['one']);
    expect((await outbox.loadAll()).map((d) => d.id), ['two']);
  });

  test(
    'newest first, and delete removes the record and all its photos',
    () async {
      await drafts.save(draft('old', createdAt: DateTime.utc(2026)));
      await drafts.save(draft('new', createdAt: DateTime.utc(2026, 6)));
      expect((await drafts.loadAll()).map((d) => d.id), ['new', 'old']);

      final first = await drafts.storePhoto('old', photo([1]));
      final retake = await drafts.storePhoto(
        'old',
        CapturedPhoto(
          bytes: Uint8List.fromList([2]),
          filename: 'camera.jpg',
          capturedAt: capturedAt.add(const Duration(seconds: 1)),
        ),
      );
      await drafts.delete('old');
      expect((await drafts.loadAll()).map((d) => d.id), ['new']);
      expect(preferences.getString(first), isNull);
      expect(preferences.getString(retake), isNull);
    },
  );

  test('a missing or damaged entry does not hide intact drafts', () async {
    await drafts.save(draft('one', photoPath: 'aldia.drafts.photo.gone_1'));
    await preferences.setString('aldia.drafts.record.broken', '{');
    final restored = (await drafts.loadAll()).single;
    expect(restored.id, 'one');
    expect(await drafts.readPhoto(restored), isNull);
  });

  test('ids that could escape the namespace are rejected', () async {
    expect(() => drafts.save(draft('../x')), throwsArgumentError);
  });
}
