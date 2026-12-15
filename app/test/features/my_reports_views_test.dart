import 'package:aldia_app/core/strings.dart';
import 'package:aldia_app/core/theme.dart';
import 'package:aldia_app/data/local_citizen_store.dart';
import 'package:aldia_app/data/report.dart';
import 'package:aldia_app/features/detail/report_detail_screen.dart';
import 'package:aldia_app/features/home/home_navigation.dart';
import 'package:aldia_app/features/home/home_screen.dart';
import 'package:aldia_app/features/home/report_map_view.dart';
import 'package:aldia_app/features/home/report_map_widgets.dart';
import 'package:aldia_app/features/mine/my_reports_screen.dart';
import 'package:aldia_app/widgets/empty_state.dart';
import 'package:aldia_app/widgets/report_tile.dart';
import 'package:aldia_app/widgets/status_chips.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../widgets/harness.dart';

void _phone(WidgetTester tester) {
  tester.view
    ..physicalSize = const Size(400, 1000)
    ..devicePixelRatio = 1;
  addTearDown(tester.view.reset);
}

void main() {
  testWidgets('map selection survives a new store and pins open the detail', (
    tester,
  ) async {
    _phone(tester);
    SharedPreferences.setMockInitialValues({});
    final prefs = await SharedPreferences.getInstance();
    final local = LocalCitizenStore(preferences: prefs);
    final reports = {detailId: stateJson('en_proceso')};
    await tester.pumpWidget(
      harness(
        home: const MyReportsScreen(),
        repository: repositoryWith(byId: reports, local: local),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.byType(StatusSummaryChip), findsOneWidget);
    await tester.tap(find.text('Mapa'));
    await tester.pumpAndSettle();
    expect(find.byType(ReportPinsMap), findsOneWidget);
    expect(find.byType(StatePin), findsOneWidget);
    expect(find.text('En proceso'), findsOneWidget);
    expect(local.mineMapView, isTrue);
    await tester.pumpWidget(const SizedBox.shrink());

    final restored = LocalCitizenStore(preferences: prefs);
    await tester.pumpWidget(
      harness(
        home: const MyReportsScreen(),
        repository: repositoryWith(byId: reports, local: restored),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.byType(ReportPinsMap), findsOneWidget);
    await tester.tap(find.byType(StatePin));
    await tester.pumpAndSettle();
    expect(find.byType(ReportDetailScreen), findsOneWidget);
    await tester.tap(find.byType(BackButton));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Lista'));
    await tester.pumpAndSettle();
    expect(find.byType(ReportPinsMap), findsNothing);
    expect(LocalCitizenStore(preferences: prefs).mineMapView, isFalse);
  });

  testWidgets(
    'favorites includes followed citizens and reacts to unfollowing',
    (tester) async {
      _phone(tester);
      final repository = repositoryWith(
        byId: {
          detailId: stateJson('nuevo'),
          mainId: stateJson('resuelto', id: mainId),
        },
        ownIds: [detailId],
      );
      await repository.follow(
        Report.fromJson(stateJson('resuelto', id: mainId)),
      );
      await tester.pumpWidget(
        harness(home: const MyReportsScreen(), repository: repository),
      );
      await tester.pumpAndSettle();
      expect(
        tester.widget<ReportTile>(find.byType(ReportTile)).report.id,
        detailId,
      );
      await tester.tap(find.text(S.mineFavorites));
      await tester.pumpAndSettle();
      expect(
        tester.widget<ReportTile>(find.byType(ReportTile)).report.id,
        mainId,
      );
      await tester.tap(find.byTooltip('Dejar de seguir reporte'));
      await tester.pumpAndSettle();
      expect(find.byType(ReportTile), findsNothing);
      expect(find.text(S.mineNoFavorites), findsOneWidget);
      expect(find.byType(EmptyState), findsOneWidget);
      await tester.tap(find.text('Mapa'));
      await tester.pumpAndSettle();
      expect(find.text(S.mineNoFavorites), findsOneWidget);
      expect(find.byType(ReportPinsMap), findsNothing);
      await tester.tap(find.text(S.mineFavorites));
      await tester.pumpAndSettle();
      expect(
        tester.widget<StatePin>(find.byType(StatePin)).report.id,
        detailId,
      );
    },
  );

  testWidgets('empty sent map keeps the view and filter controls usable', (
    tester,
  ) async {
    _phone(tester);
    await tester.pumpWidget(
      harness(home: const MyReportsScreen(), repository: repositoryWith()),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Mapa'));
    await tester.pumpAndSettle();
    expect(find.byType(EmptyState), findsOneWidget);
    expect(find.text(S.mineNoMapReports), findsOneWidget);
    expect(find.text('Lista'), findsOneWidget);
    expect(find.text(S.mineFavorites), findsOneWidget);
    expect(find.byType(ReportPinsMap), findsNothing);
  });

  testWidgets(
    'own state change badges the shell and opening a retained tab clears it',
    (tester) async {
      _phone(tester);
      final semantics = tester.ensureSemantics();
      final reports = {detailId: stateJson('nuevo')};
      final repository = repositoryWith(byId: reports);
      await tester.pumpWidget(
        harness(home: const HomeScreen(), repository: repository),
      );
      await tester.pumpAndSettle();
      expect(repository.local.changedOwnIds, isEmpty);
      for (final state in ['en_proceso', 'resuelto']) {
        reports[detailId] = stateJson(state);
        await repository.get(detailId);
        await tester.pumpAndSettle();
        expect(
          tester
              .widget<HomeNavigationBar>(find.byType(HomeNavigationBar))
              .hasReportChanges,
          isTrue,
        );
        expect(find.bySemanticsLabel(RegExp(S.mineChanges)), findsOneWidget);
        await tester.tap(find.text(S.myReports));
        await tester.pumpAndSettle();
        expect(repository.local.changedOwnIds, isEmpty);
        expect(
          tester
              .widget<HomeNavigationBar>(find.byType(HomeNavigationBar))
              .hasReportChanges,
          isFalse,
        );
        expect(find.text(S.mineUpdated), findsOneWidget);
        await tester.tap(find.text('Inicio'));
        await tester.pumpAndSettle();
      }
      semantics.dispose();
    },
  );

  test('changedFirst lists changed reports first and keeps each order', () {
    Report report(String id) => Report.fromJson(stateJson('nuevo', id: id));
    final reports = [report(mainId), report(detailId), report('c')];
    expect(changedFirst(reports, {'c', detailId}).map((r) => r.id), [
      detailId,
      'c',
      mainId,
    ]);
    expect(changedFirst(reports, const {}).map((r) => r.id), [
      mainId,
      detailId,
      'c',
    ]);
  });

  testWidgets('a report whose state changed moves to the top for the visit', (
    tester,
  ) async {
    _phone(tester);
    // mainId is newer, so it is listed first until detailId changes state.
    final reports = {
      mainId: stateJson(
        'nuevo',
        id: mainId,
        extra: const {'created_at': '2026-11-20T09:00:00Z'},
      ),
      detailId: stateJson('nuevo'),
    };
    final repository = repositoryWith(byId: reports);
    await tester.pumpWidget(
      harness(home: const HomeScreen(), repository: repository),
    );
    await tester.pumpAndSettle();
    Finder tile(String id) => find.byWidgetPredicate(
      (widget) => widget is ReportTile && widget.report.id == id,
    );
    bool listedFirst(String id, String other) =>
        tester.getTopLeft(tile(id)).dy < tester.getTopLeft(tile(other)).dy;

    await tester.tap(find.text(S.myReports));
    await tester.pumpAndSettle();
    expect(listedFirst(mainId, detailId), isTrue);
    await tester.tap(find.text('Inicio'));
    await tester.pumpAndSettle();

    reports[detailId] = stateJson('en_proceso');
    await repository.get(detailId);
    await tester.pumpAndSettle();
    await tester.tap(find.text(S.myReports));
    await tester.pumpAndSettle();
    expect(listedFirst(detailId, mainId), isTrue);
    expect(find.text(S.mineUpdated), findsOneWidget);

    // Opening it clears the marker but keeps its place for this visit.
    await tester.tap(tile(detailId));
    await tester.pumpAndSettle();
    expect(find.byType(ReportDetailScreen), findsOneWidget);
    Navigator.of(tester.element(find.byType(ReportDetailScreen))).pop();
    await tester.pumpAndSettle();
    expect(find.text(S.mineUpdated), findsNothing);
    expect(listedFirst(detailId, mainId), isTrue);

    // A new visit is back to newest first.
    await tester.tap(find.text('Inicio'));
    await tester.pumpAndSettle();
    await tester.tap(find.text(S.myReports));
    await tester.pumpAndSettle();
    expect(listedFirst(mainId, detailId), isTrue);
  });

  testWidgets('status summary keeps the word and token dot in both themes', (
    tester,
  ) async {
    _phone(tester);
    for (final brightness in Brightness.values) {
      await tester.pumpWidget(
        MaterialApp(
          theme: brightness == Brightness.dark
              ? buildDarkTheme()
              : buildTheme(),
          home: const Scaffold(body: StatusSummaryChip(state: 'en_proceso')),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('En proceso'), findsOneWidget);
      final dot = tester.widget<Container>(
        find.descendant(
          of: find.byType(StatusDot),
          matching: find.byType(Container),
        ),
      );
      expect(
        (dot.decoration! as BoxDecoration).color,
        AldiaColors.status('en_proceso', brightness),
      );
      expect(tester.takeException(), isNull);
    }
  });
}
