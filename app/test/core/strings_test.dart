import 'package:aldia_app/core/strings.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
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
