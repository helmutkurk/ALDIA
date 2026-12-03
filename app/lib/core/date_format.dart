import 'package:intl/intl.dart';

/// Spanish fallback for callers without a UI locale.
const appLanguageCode = 'es';

extension DateTimeX on DateTime? {
  // 3 de noviembre de 2026, 14:44 — where the date is the point (detail).
  String formattedDateTime([String languageCode = appLanguageCode]) {
    if (this == null) return '—';

    return DateFormat(
      languageCode == 'en' ? 'MMM d, y, h:mm a' : "d 'de' MMMM 'de' y, HH:mm",
      languageCode,
    ).format(this!.toLocal());
  }

  // 3 nov 2026 — dense lists.
  String formattedDate([String languageCode = appLanguageCode]) {
    if (this == null) return '—';

    return DateFormat(
      languageCode == 'en' ? 'MMM d, y' : 'd MMM y',
      languageCode,
    ).format(this!.toLocal());
  }
}
