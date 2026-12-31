import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Device-local choices. Missing or unknown values follow the device.
/// Without a preferences backend, tests keep choices in memory.
class AppPreferences extends ChangeNotifier {
  AppPreferences({SharedPreferences? preferences})
    : _preferences = preferences {
    _themeMode = switch (preferences?.getString(themeKey)) {
      'light' => ThemeMode.light,
      'dark' => ThemeMode.dark,
      _ => ThemeMode.system,
    };
    _language = switch (preferences?.getString(languageKey)) {
      'es' => 'es',
      'en' => 'en',
      _ => 'system',
    };
    _locationPromptDone = preferences?.getBool(locationPromptKey) ?? false;
  }

  static const themeKey = 'appearance';
  static const languageKey = 'language';
  static const locationPromptKey = 'location_prompt_done';

  /// Prefix of the "tour seen" flags, one per coach mark tour id.
  static const coachMarksKeyPrefix = 'coach_marks_seen_';
  final SharedPreferences? _preferences;
  late ThemeMode _themeMode;
  late String _language;
  late bool _locationPromptDone;

  /// The open-time location prompt was answered (or is not needed); it is
  /// never shown again. Later requests happen in Explorar and the report flow.
  bool get locationPromptDone => _locationPromptDone;

  Future<void> markLocationPromptDone() async {
    _locationPromptDone = true;
    // A failed save only means the prompt may show once more.
    await _preferences?.setBool(locationPromptKey, true);
  }

  final _coachMarksSeen = <String>{};

  /// The coach mark tour [id] was finished or skipped. Without a preferences
  /// backend (tests) tours count as seen, so they never cover a test screen;
  /// tests that cover the tour pass a backend.
  bool coachMarksSeen(String id) =>
      _preferences == null ||
      _coachMarksSeen.contains(id) ||
      (_preferences.getBool('$coachMarksKeyPrefix$id') ?? false);

  Future<void> markCoachMarksSeen(String id) async {
    _coachMarksSeen.add(id);
    // A failed save only means the tour may show once more.
    await _preferences?.setBool('$coachMarksKeyPrefix$id', true);
  }

  ThemeMode get themeMode => _themeMode;
  String get language => _language;
  Locale? get locale => switch (_language) {
    'es' => const Locale('es', 'GT'),
    'en' => const Locale('en'),
    _ => null,
  };

  Future<void> setThemeMode(ThemeMode mode) async {
    if (await _preferences?.setString(themeKey, mode.name) == false) {
      throw StateError('Could not save appearance');
    }
    _themeMode = mode;
    notifyListeners();
  }

  Future<void> setLanguage(String language) async {
    assert(['system', 'es', 'en'].contains(language));
    if (await _preferences?.setString(languageKey, language) == false) {
      throw StateError('Could not save language');
    }
    _language = language;
    notifyListeners();
  }
}
