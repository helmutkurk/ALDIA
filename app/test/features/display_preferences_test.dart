import 'package:aldia_app/app.dart';
import 'package:aldia_app/core/app_preferences.dart';
import 'package:aldia_app/core/theme.dart';
import 'package:aldia_app/data/report.dart';
import 'package:aldia_app/features/detail/report_detail_screen.dart';
import 'package:aldia_app/features/home/home_landing.dart';
import 'package:aldia_app/features/home/home_navigation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../support/fakes.dart';
import '../support/offline_tiles.dart';
import '../widgets/harness.dart';

void _tall(WidgetTester tester) {
  tester.view.physicalSize = const Size(800, 2000);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);
}

Finder _navText(String text) => find.descendant(
  of: find.byType(HomeNavigationBar),
  matching: find.text(text),
);

Widget _app(AppPreferences preferences) => AldiaApp(
  preferences: preferences,
  repository: repositoryWith(),
  location: FakeLocation(null),
  photos: FakePhotos(),
  geocoder: FakeGeocoder(),
  tileProvider: OfflineTileProvider(),
);

Future<void> _select(WidgetTester tester, String key, String option) async {
  final control = find.byKey(ValueKey(key));
  await tester.ensureVisible(control);
  await tester.tap(control);
  await tester.pumpAndSettle();
  await tester.tap(find.text(option).last);
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('Idioma changes navigation to English and survives restart', (
    tester,
  ) async {
    _tall(tester);
    SharedPreferences.setMockInitialValues({
      // The Inicio tour is covered by coach_marks_test.dart.
      '${AppPreferences.coachMarksKeyPrefix}home': true,
    });
    final storage = await SharedPreferences.getInstance();
    final preferences = AppPreferences(preferences: storage);
    addTearDown(preferences.dispose);
    await tester.pumpWidget(_app(preferences));
    await tester.pumpAndSettle();
    expect(_navText('Inicio'), findsOneWidget);
    await tester.tap(_navText('Perfil'));
    await tester.pumpAndSettle();
    await _select(tester, 'language-choice', 'English');

    for (final label in [
      'Home',
      'Notices',
      'Report',
      'My reports',
      'Profile',
    ]) {
      expect(_navText(label), findsOneWidget);
    }
    expect(storage.getString(AppPreferences.languageKey), 'en');

    await tester.pumpWidget(const SizedBox.shrink());
    await storage.reload();
    final restarted = AppPreferences(preferences: storage);
    addTearDown(restarted.dispose);
    await tester.pumpWidget(_app(restarted));
    await tester.pumpAndSettle();
    expect(_navText('Home'), findsOneWidget);
    expect(find.text('Report a problem'), findsOneWidget);
    expect(tester.takeException(), isNull);

    await tester.tap(_navText('Profile'));
    await tester.pumpAndSettle();
    await _select(tester, 'language-choice', 'Español');
    expect(_navText('Inicio'), findsOneWidget);
    await _select(tester, 'language-choice', 'Sistema');
    expect(restarted.locale, isNull);
    expect(storage.getString(AppPreferences.languageKey), 'system');
  });

  testWidgets('Apariencia changes the theme and survives restart', (
    tester,
  ) async {
    _tall(tester);
    SharedPreferences.setMockInitialValues({
      // The Inicio tour is covered by coach_marks_test.dart.
      '${AppPreferences.coachMarksKeyPrefix}home': true,
    });
    final storage = await SharedPreferences.getInstance();
    final preferences = AppPreferences(preferences: storage);
    addTearDown(preferences.dispose);
    await tester.pumpWidget(_app(preferences));
    await tester.pumpAndSettle();
    await tester.tap(_navText('Perfil'));
    await tester.pumpAndSettle();
    await _select(tester, 'appearance-choice', 'Oscuro');
    expect(storage.getString(AppPreferences.themeKey), 'dark');
    expect(
      Theme.of(tester.element(find.byType(HomeNavigationBar))).brightness,
      Brightness.dark,
    );

    await tester.pumpWidget(const SizedBox.shrink());
    await storage.reload();
    final restarted = AppPreferences(preferences: storage);
    addTearDown(restarted.dispose);
    await tester.pumpWidget(_app(restarted));
    await tester.pumpAndSettle();
    final context = tester.element(find.byType(Landing));
    expect(Theme.of(context).brightness, Brightness.dark);
    expect(
      tester
          .widget<ColoredBox>(
            find
                .descendant(
                  of: find.byType(Landing),
                  matching: find.byType(ColoredBox),
                )
                .first,
          )
          .color,
      AldiaColors.darkBackground,
    );
    expect(
      Theme.of(context).scaffoldBackgroundColor,
      AldiaColors.darkBackground,
    );
    expect(tester.takeException(), isNull);

    await tester.tap(_navText('Perfil'));
    await tester.pumpAndSettle();
    await _select(tester, 'appearance-choice', 'Claro');
    expect(
      Theme.of(tester.element(find.byType(HomeNavigationBar))).brightness,
      Brightness.light,
    );
    await _select(tester, 'appearance-choice', 'Sistema');
    expect(restarted.themeMode, ThemeMode.system);
    expect(storage.getString(AppPreferences.themeKey), 'system');
  });

  testWidgets('system follows live device changes with Spanish fallback', (
    tester,
  ) async {
    final preferences = AppPreferences();
    addTearDown(preferences.dispose);
    addTearDown(tester.platformDispatcher.clearPlatformBrightnessTestValue);
    await tester.pumpWidget(_app(preferences));
    await tester.pumpAndSettle();
    expect(_navText('Inicio'), findsOneWidget);

    tester.platformDispatcher.localesTestValue = const [Locale('en', 'US')];
    tester.platformDispatcher.platformBrightnessTestValue = Brightness.dark;
    await tester.pumpAndSettle();
    expect(_navText('Home'), findsOneWidget);
    expect(
      Theme.of(tester.element(find.byType(Landing))).brightness,
      Brightness.dark,
    );

    tester.platformDispatcher.localesTestValue = const [Locale('fr')];
    await tester.pumpAndSettle();
    expect(_navText('Inicio'), findsOneWidget);
    tester.platformDispatcher.localesTestValue = const [Locale('es', 'MX')];
    await tester.pumpAndSettle();
    expect(_navText('Inicio'), findsOneWidget);

    await preferences.setLanguage('en');
    await preferences.setThemeMode(ThemeMode.light);
    await tester.pumpAndSettle();
    expect(_navText('Home'), findsOneWidget);
    expect(
      Theme.of(tester.element(find.byType(Landing))).brightness,
      Brightness.light,
    );
  });

  testWidgets(
    'dark English report detail translates labels and keeps API notes',
    (tester) async {
      _tall(tester);
      final json = stateJson(
        'en_revision',
        extra: {
          'public_note': 'Mensaje del municipio',
          'events': [
            {
              'at': '2026-11-19T20:00:00Z',
              'actor_role': 'operator',
              'to_state': 'en_revision',
              'public_note': 'Cuadrilla asignada',
            },
          ],
        },
      );
      await tester.pumpWidget(
        harness(
          home: ReportDetailScreen(report: Report.fromJson(json)),
          repository: repositoryWith(byId: {detailId: json}),
          theme: buildDarkTheme(),
          locale: const Locale('en'),
        ),
      );
      await tester.pumpAndSettle();
      final context = tester.element(find.byType(ReportDetailScreen));
      expect(
        Theme.of(context).scaffoldBackgroundColor,
        AldiaColors.darkBackground,
      );
      expect(Theme.of(context).brightness, Brightness.dark);
      expect(
        tester
            .widgetList<Material>(
              find.descendant(
                of: find.byType(ReportDetailScreen),
                matching: find.byType(Material),
              ),
            )
            .any((material) => material.color == AldiaColors.darkBackground),
        isTrue,
      );
      expect(find.text('Pothole'), findsOneWidget);
      expect(find.text('Under review'), findsWidgets);
      expect(find.text('History'), findsOneWidget);
      expect(find.text('Cuadrilla asignada'), findsOneWidget);
      expect(find.text('Mensaje del municipio'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );
}
