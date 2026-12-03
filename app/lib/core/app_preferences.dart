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
  }

  static const themeKey = 'appearance';
  static const languageKey = 'language';
  final SharedPreferences? _preferences;
  late ThemeMode _themeMode;
  late String _language;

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
