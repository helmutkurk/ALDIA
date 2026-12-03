import 'dart:io';

import 'package:aldia_app/core/strings.dart';
import 'package:flutter_test/flutter_test.dart';

/// English lookups are keyed by the Spanish text. Changing a Spanish constant
/// without updating [englishStrings] would silently show Spanish in English.
void main() {
  test('every plain Spanish constant in S has an English entry', () {
    final source = File('lib/core/strings.dart').readAsStringSync();
    final constants = RegExp(r"static const \w+ =\s*'((?:[^'\\$]|\\.)*)';")
        .allMatches(source)
        .map((m) => m.group(1)!.replaceAll(r"\'", "'"));
    final missing = constants
        .where(
          (spanish) =>
              RegExp('[a-záéíóúñ]', caseSensitive: false).hasMatch(spanish),
        )
        .where((spanish) => !englishStrings.containsKey(spanish))
        .toList();
    expect(missing, isEmpty, reason: 'Add these to englishStrings');
  });
}
