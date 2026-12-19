import 'package:aldia_app/core/strings.dart';
import 'package:aldia_app/core/citizen_states.dart';
import 'package:aldia_app/core/date_format.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  const english = LocalizedStrings('en');
  final now = DateTime(2026, 12, 2, 12);

  test('English age uses singular and plural, including future timestamps', () {
    for (final (duration, expected) in [
      (const Duration(days: 1), '1 day ago'),
      (const Duration(days: 3), '3 days ago'),
      (const Duration(hours: 1), '1 hour ago'),
      (const Duration(hours: 5), '5 hours ago'),
      (const Duration(minutes: 1), '1 minute ago'),
      (const Duration(minutes: 7), '7 minutes ago'),
      (Duration.zero, '0 minutes ago'),
      (const Duration(minutes: -1), '0 minutes ago'),
    ]) {
      final created = now.subtract(duration);
      expect(english.age(created, now), expected);
      expect(english.sentAgo(created, now), 'Sent $expected');
    }
  });

  test('English counts use report and problem plurals', () {
    expect(english.clusterCount(0), '0 reports');
    expect(english.clusterCount(1), '1 report');
    expect(english.clusterCount(1234), '1,234 reports');
    expect(english.clusterSheetTitle(1), '1 report in this area');
    expect(english.clusterSheetTitle(2), '2 reports in this area');
    expect(english.reportsToday(0), '0 problems reported in your area today');
    expect(english.reportsToday(1), '1 problem reported in your area today');
    expect(english.reportsToday(2), '2 problems reported in your area today');
    expect(english.resolvedReports(1), 'resolved report');
    expect(english.resolvedReports(2), 'resolved reports');
    expect(english.listShowing(1, 1), 'Showing 1 of 1 report');
    expect(english.listShowing(2, 3), 'Showing 2 of 3 reports');
  });

  test('English dates use US order without Spanish connecting words', () {
    final date = DateTime(2026, 12, 2, 14, 30);
    expect(date.formattedDate('en'), 'Dec 2, 2026');
    expect(date.formattedDateTime('en'), 'Dec 2, 2026, 2:30 PM');
    expect(date.formattedDateTime('es'), '2 de diciembre de 2026, 14:30');
  });

  test('all onboarding pages and citizen states have English wording', () {
    expect(english.onboardingTitles, hasLength(S.onboardingTitles.length));
    for (var i = 0; i < S.onboardingTitles.length; i++) {
      expect(english.onboardingTitles[i], isNot(S.onboardingTitles[i]));
      expect(english.onboardingBodies[i], isNot(S.onboardingBodies[i]));
    }
    for (final entry in citizenStates.entries) {
      final translated = citizenStateFor(entry.key, strings: english);
      expect(translated.label, isNot(entry.value.label), reason: entry.key);
      expect(
        translated.explanation,
        isNot(entry.value.explanation),
        reason: entry.key,
      );
    }
    expect(english.text('an unknown API value'), 'an unknown API value');
  });

  test('citizen references are short and uppercase in both languages', () {
    const id = 'abcdef12-3456-4789-8123-123456789abc';
    expect(S.reference(id), 'Referencia: ABCDEF12');
    expect(const LocalizedStrings('es').reference(id), 'Referencia: ABCDEF12');
    expect(english.reference(id), 'Reference: ABCDEF12');
    expect(S.reference('ab12'), 'Referencia: AB12');
    expect(english.reference(''), 'Reference: ');
  });

  group('S.age', () {
    final now = DateTime(2026, 12, 2, 12);

    test('uses the singular for one day', () {
      final created = now.subtract(const Duration(days: 1, hours: 3));
      expect(S.age(created, now), 'Hace 1 día');
      expect(S.sentAgo(created, now), 'Enviado hace 1 día');
    });

    test('uses the plural for more than one day', () {
      expect(S.age(now.subtract(const Duration(days: 3)), now), 'Hace 3 días');
    });

    test('falls back to hours and minutes', () {
      expect(S.age(now.subtract(const Duration(hours: 5)), now), 'Hace 5 h');
      expect(
        S.age(now.subtract(const Duration(minutes: 7)), now),
        'Hace 7 min',
      );
    });
  });
}
