import '../../core/strings.dart';
import '../../data/report.dart';

class VerificationFeedback {
  const VerificationFeedback(this.title, this.reason, this.fix);
  final String title;
  final String reason;
  final String fix;
}

VerificationFeedback feedbackFor(
  VerificationCheck check,
  String category, {
  LocalizedStrings strings = const LocalizedStrings('es'),
}) {
  final title = strings.checkTitles[check.name] ?? strings.checks;
  if (check.passed) return VerificationFeedback(title, strings.checkPassed, '');
  final (reason, fix) = switch (check.name) {
    'category' => (strings.categoryReason(category), strings.categoryFix),
    'place' => (strings.placeReason, strings.placeFix),
    'duplicate' => (strings.duplicateReason, strings.duplicateFix),
    'freshness' => (strings.freshnessReason, strings.freshnessFix),
    'image' => (strings.imageReason, strings.imageFix),
    _ => (strings.checkUnknown, strings.checkUnknownFix),
  };
  return VerificationFeedback(title, reason, fix);
}

List<VerificationCheck> orderedFailures(Verification verification) {
  // Easiest fix first: one tap, then moving the pin, then a new photo.
  const order = ['category', 'place', 'duplicate', 'freshness', 'image'];
  int rank(String name) => order.contains(name) ? order.indexOf(name) : 5;
  return verification.checks.where((c) => !c.passed).toList()
    ..sort((a, b) => rank(a.name).compareTo(rank(b.name)));
}
