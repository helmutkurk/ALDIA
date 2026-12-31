import 'package:aldia_app/app.dart';
import 'package:aldia_app/core/app_preferences.dart';
import 'package:aldia_app/core/strings.dart';
import 'package:aldia_app/features/coach_marks/coach_marks.dart';
import 'package:aldia_app/features/coach_marks/home_tour.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../support/fakes.dart';
import '../support/offline_tiles.dart';

const _homeKey = '${AppPreferences.coachMarksKeyPrefix}${CoachMarkTours.home}';
const _exploreKey =
    '${AppPreferences.coachMarksKeyPrefix}${CoachMarkTours.explore}';

void main() {
  late SharedPreferences storage;

  Future<AppPreferences> open(
    WidgetTester tester, {
    Map<String, Object> seen = const {},
  }) async {
    SharedPreferences.setMockInitialValues(seen);
    storage = await SharedPreferences.getInstance();
    final preferences = AppPreferences(preferences: storage);
    addTearDown(preferences.dispose);
    await tester.pumpWidget(
      AldiaApp(
        repository: fakeRepository(),
        location: FakeLocation(null),
        photos: FakePhotos(),
        tileProvider: OfflineTileProvider(),
        preferences: preferences,
      ),
    );
    await _pumpBriefly(tester);
    return preferences;
  }

  testWidgets('the Inicio tour shows once and Saltar remembers it', (
    tester,
  ) async {
    await open(tester);
    expect(find.byType(CoachMarksView), findsOneWidget);
    expect(find.text(S.coachReportTitle), findsOneWidget);
    expect(find.text(S.coachStep(1, 6)), findsOneWidget);

    await tester.tap(find.text(S.coachSkip));
    await _pumpBriefly(tester);
    expect(find.byType(CoachMarksView), findsNothing);
    expect(storage.getBool(_homeKey), isTrue);

    // A new start does not show it again.
    await tester.pumpWidget(const SizedBox.shrink());
    await open(tester, seen: {_homeKey: true});
    expect(find.byType(CoachMarksView), findsNothing);
  });

  testWidgets('Siguiente walks every step and the last one closes', (
    tester,
  ) async {
    await open(tester);
    final titles = [
      S.coachReportTitle,
      S.coachMapTitle,
      S.coachNavReportTitle,
      'Avisos',
      S.myReports,
      'Perfil',
    ];
    for (var i = 0; i < titles.length; i++) {
      final card = find.byType(CoachMarksView);
      expect(
        find.descendant(of: card, matching: find.text(titles[i])),
        findsOneWidget,
      );
      expect(find.text(S.coachStep(i + 1, titles.length)), findsOneWidget);
      final last = i == titles.length - 1;
      await tester.tap(find.text(last ? S.coachDone : S.next));
      await _pumpBriefly(tester);
    }
    expect(find.byType(CoachMarksView), findsNothing);
    expect(storage.getBool(_homeKey), isTrue);
  });

  testWidgets('steps move on by themselves', (tester) async {
    await open(tester);
    expect(find.text(S.coachStep(1, 6)), findsOneWidget);
    await tester.pump(coachMarkStepDuration);
    await _pumpBriefly(tester);
    expect(find.text(S.coachStep(2, 6)), findsOneWidget);
    expect(find.text(S.coachMapTitle), findsOneWidget);
  });

  testWidgets('with a screen reader the steps wait for Siguiente', (
    tester,
  ) async {
    tester.platformDispatcher.accessibilityFeaturesTestValue =
        const FakeAccessibilityFeatures(accessibleNavigation: true);
    addTearDown(tester.platformDispatcher.clearAccessibilityFeaturesTestValue);
    await open(tester);
    await tester.pump(coachMarkStepDuration * 2);
    await _pumpBriefly(tester);
    expect(find.text(S.coachStep(1, 6)), findsOneWidget);
    expect(find.byType(LinearProgressIndicator), findsNothing);
  });

  testWidgets('Perfil replays the tour over Inicio', (tester) async {
    await open(tester, seen: {_homeKey: true});
    expect(find.byType(CoachMarksView), findsNothing);

    await tester.tap(find.text('Perfil'));
    await tester.pumpAndSettle();
    await tester.scrollUntilVisible(find.text(S.coachReplay), 200);
    await tester.tap(find.text(S.coachReplay));
    await _pumpBriefly(tester);
    expect(find.byType(CoachMarksView), findsOneWidget);
    expect(find.text(S.coachReportTitle), findsOneWidget);
    await tester.tap(find.text(S.coachSkip));
    await _pumpBriefly(tester);
    expect(find.byType(CoachMarksView), findsNothing);
  });

  testWidgets('Explorar has its own tour with the filters, shown once', (
    tester,
  ) async {
    await open(tester, seen: {_homeKey: true});
    await tester.ensureVisible(find.text('Ver reportes cercanos'));
    await _pumpBriefly(tester);
    await tester.tap(find.text('Ver reportes cercanos'));
    await _pumpBriefly(tester);
    expect(find.byType(CoachMarksView), findsOneWidget);
    expect(find.text(S.coachModeTitle), findsOneWidget);
    await tester.tap(find.text(S.next));
    await _pumpBriefly(tester);
    expect(find.text(S.coachFiltersBody), findsOneWidget);
    await tester.tap(find.text(S.coachSkip));
    await _pumpBriefly(tester);
    expect(storage.getBool(_exploreKey), isTrue);

    await tester.tap(find.byTooltip(S.backToHome));
    await _pumpBriefly(tester);
    await tester.ensureVisible(find.text('Ver reportes cercanos'));
    await _pumpBriefly(tester);
    await tester.tap(find.text('Ver reportes cercanos'));
    await _pumpBriefly(tester);
    expect(find.byType(CoachMarksView), findsNothing);
  });

  testWidgets('without saved preferences no tour covers Inicio', (
    tester,
  ) async {
    await tester.pumpWidget(
      AldiaApp(
        repository: fakeRepository(),
        location: FakeLocation(null),
        photos: FakePhotos(),
        tileProvider: OfflineTileProvider(),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.byType(CoachMarksView), findsNothing);
  });

  testWidgets('the tour works at text scale 2.0', (tester) async {
    tester.platformDispatcher.textScaleFactorTestValue = 2;
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
    await open(tester);
    for (var i = 0; i < 6; i++) {
      expect(tester.takeException(), isNull);
      await tester.tap(find.text(i == 5 ? S.coachDone : S.next));
      await _pumpBriefly(tester);
    }
    expect(find.byType(CoachMarksView), findsNothing);
  });

  testWidgets('tour buttons are at least 48 dp', (tester) async {
    await open(tester);
    for (final label in [S.coachSkip, S.next]) {
      final size = tester.getSize(
        find.ancestor(
          of: find.text(label),
          matching: find.byWidgetPredicate((w) => w is ButtonStyleButton),
        ),
      );
      expect(size.height, greaterThanOrEqualTo(48));
      expect(size.width, greaterThanOrEqualTo(48));
    }
  });
}

/// Lets prompts and route transitions finish without running the step timer
/// out (pumpAndSettle would wait for the whole tour).
Future<void> _pumpBriefly(WidgetTester tester) async {
  for (var i = 0; i < 10; i++) {
    await tester.pump(const Duration(milliseconds: 60));
  }
}
