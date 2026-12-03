import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'report.dart';

class CitizenNotice {
  const CitizenNotice({
    required this.reportId,
    required this.category,
    required this.state,
    required this.at,
  });
  final String reportId;
  final String category;
  final String state;
  final DateTime at;

  Map<String, Object?> toJson() => {
    'id': reportId,
    'category': category,
    'state': state,
    'at': at.toIso8601String(),
  };
  factory CitizenNotice.fromJson(Map<String, Object?> json) => CitizenNotice(
    reportId: json['id'] as String,
    category: json['category'] as String,
    state: json['state'] as String,
    at: DateTime.parse(json['at'] as String),
  );
}

/// Device-only follows, observed states and inbox. No push or remote account.
/// Tests use the in-memory default; production injects preferences once.
class LocalCitizenStore extends ChangeNotifier {
  LocalCitizenStore({SharedPreferences? preferences})
    : _preferences = preferences {
    final raw = preferences?.getString(_key);
    if (raw != null) {
      try {
        final json = jsonDecode(raw) as Map<String, Object?>;
        _followed.addAll((json['followed'] as List<Object?>).cast<String>());
        _states.addAll(
          (json['states'] as Map<String, Object?>).cast<String, String>(),
        );
        _notices.addAll(
          (json['notices'] as List<Object?>).map(
            (e) => CitizenNotice.fromJson(
              Map<String, Object?>.from(e as Map<Object?, Object?>),
            ),
          ),
        );
        showName = json['show_name'] as bool? ?? false;
        _ownIds.addAll(
          (json['own_ids'] as List<Object?>? ?? []).cast<String>(),
        );
        _mineSeen.addAll(
          (json['mine_seen'] as Map<String, Object?>? ?? {})
              .cast<String, String>(),
        );
        mineMapView = json['mine_map'] as bool? ?? false;
      } on FormatException {
        /* A damaged inbox must not block reporting. */
      } on TypeError {
        /* Old/incomplete local records are optional. */
      }
    }
  }

  static const _key = 'citizen_local_v1';
  final SharedPreferences? _preferences;
  final _followed = <String>{};
  final _states = <String, String>{};
  final _ownIds = <String>{};
  final _mineSeen = <String, String>{};
  bool mineMapView = false;
  final _notices = <CitizenNotice>[];
  Future<void> _pending = Future.value();
  bool showName = false;
  List<CitizenNotice> get notices => List.unmodifiable(_notices);
  bool follows(String id) => _followed.contains(id);
  bool owns(String id) => _ownIds.contains(id);
  Set<String> get changedOwnIds => {
    for (final id in _ownIds)
      if (_mineSeen.containsKey(id) &&
          _states.containsKey(id) &&
          _mineSeen[id] != _states[id])
        id,
  };

  Future<void> setMineMapView(bool value) {
    mineMapView = value;
    return _save();
  }

  /// Ownership comes from sent device ids or the authenticated account endpoint.
  Future<void> registerOwnIds(Iterable<String> ids) {
    final added = ids.where((id) => !_ownIds.contains(id)).toList();
    if (added.isEmpty) return Future.value();
    _ownIds.addAll(added);
    return _save();
  }

  /// Acknowledge only the states actually displayed, not a later observation.
  Future<void> markMineSeen(Iterable<Report> reports) {
    var changed = false;
    for (final report in reports) {
      if (owns(report.id) && _mineSeen[report.id] != report.citizenState) {
        _mineSeen[report.id] = report.citizenState;
        changed = true;
      }
    }
    return changed ? _save() : Future.value();
  }

  /// Opening Mis reportes also acknowledges the last known offline states.
  Future<void> markMineOpened() {
    final changed = changedOwnIds;
    if (changed.isEmpty) return Future.value();
    for (final id in changed) {
      _mineSeen[id] = _states[id]!;
    }
    return _save();
  }

  List<String> get followedIds =>
      List.unmodifiable(_followed.toList().reversed);

  Future<void> _save() {
    final snapshot = jsonEncode({
      'followed': _followed.toList(),
      'states': _states,
      'notices': _notices.map((n) => n.toJson()).toList(),
      'show_name': showName,
      'own_ids': _ownIds.toList(),
      'mine_seen': _mineSeen,
      'mine_map': mineMapView,
    });
    final result = _pending.then((_) async {
      if (_preferences case final prefs?) {
        if (!await prefs.setString(_key, snapshot)) {
          throw StateError('Local storage unavailable');
        }
      }
    });
    _pending = result.catchError((Object _) {});
    notifyListeners();
    return result;
  }

  Future<void> setFollow(String id, bool value) {
    value ? _followed.add(id) : _followed.remove(id);
    return _save();
  }

  Future<void> setShowName(bool value) {
    showName = value;
    return _save();
  }

  Future<void> observe(List<Report> reports) async {
    var changed = false;
    for (final report in reports) {
      final previous = _states[report.id];
      if (owns(report.id) && !_mineSeen.containsKey(report.id)) {
        _mineSeen[report.id] = previous ?? report.citizenState;
        changed = true;
      }
      if (previous == report.citizenState) continue;
      if (previous != null) {
        _notices.insert(
          0,
          CitizenNotice(
            reportId: report.id,
            category: report.category,
            state: report.citizenState,
            at: report.stateChangedAt ?? DateTime.now().toUtc(),
          ),
        );
      }
      _states[report.id] = report.citizenState;
      changed = true;
    }
    if (_notices.length > 100) _notices.removeRange(100, _notices.length);
    if (changed) await _save();
  }

  Future<void> clear() {
    _followed.clear();
    _states.clear();
    _ownIds.clear();
    _mineSeen.clear();
    mineMapView = false;
    _notices.clear();
    showName = false;
    return _save();
  }
}
