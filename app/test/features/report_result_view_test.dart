import 'dart:convert';

import 'package:aldia_app/core/strings.dart';
import 'package:aldia_app/data/api_client.dart';
import 'package:aldia_app/data/report.dart';
import 'package:aldia_app/data/report_repository.dart';
import 'package:aldia_app/features/report/report_flow_controller.dart';
import 'package:aldia_app/features/report/report_result_view.dart';
import 'package:aldia_app/widgets/report_tile.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:latlong2/latlong.dart';
import 'package:provider/provider.dart';

import '../support/fakes.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  final haptics = <String>[];
  setUp(() {
    haptics.clear();
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(const MethodChannel('haptic_feedback'), (
          call,
        ) async {
          if (call.method == 'canVibrate') return true;
          haptics.add(call.method);
          return null;
        });
  });
  tearDown(() {
    TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger
        .setMockMethodCallHandler(const MethodChannel('haptic_feedback'), null);
  });

  for (final reducedMotion in [false, true]) {
    for (final status in ['verified', 'pending']) {
      testWidgets('$status send feedback with reduced motion: $reducedMotion', (
        tester,
      ) async {
        final repository = fakeRepository();
        addTearDown(repository.local.dispose);
        final controller =
            ReportFlowController(
                repository: repository,
                location: FakeLocation(null),
                photos: FakePhotos(),
              )
              ..submitState = SubmitState.done
              ..result = Report.fromJson(reportJson(status: status));
        addTearDown(controller.dispose);
        Widget result({required bool disableAnimations}) =>
            Provider<ReportRepository>.value(
              value: repository,
              child: MaterialApp(
                home: MediaQuery(
                  data: MediaQueryData(disableAnimations: disableAnimations),
                  child: Scaffold(
                    body: SingleChildScrollView(
                      child: ResultView(controller: controller),
                    ),
                  ),
                ),
              ),
            );
        await tester.pumpWidget(result(disableAnimations: reducedMotion));
        final pulse = find.descendant(
          of: find.byType(ResultView),
          matching: find.byType(ScaleTransition),
        );
        expect(find.text('Referencia: 11111111'), findsOneWidget);
        expect(find.textContaining(controller.result!.id), findsNothing);
        expect(haptics, ['success']);
        if (reducedMotion) {
          expect(pulse, findsNothing);
        } else {
          expect(
            tester.widget<ScaleTransition>(pulse).scale.value,
            lessThan(1),
          );
          await tester.pump(const Duration(milliseconds: 250));
          expect(
            tester.widget<ScaleTransition>(pulse).scale.value,
            greaterThan(1),
          );
          await tester.pumpAndSettle();
          expect(tester.widget<ScaleTransition>(pulse).scale.value, 1);
        }
        await tester.pumpWidget(result(disableAnimations: true));
        await tester.pumpAndSettle();
        expect(pulse, findsNothing);
        expect(haptics, [
          'success',
        ], reason: 'rebuilds must not repeat feedback');
        expect(find.byIcon(Icons.check_circle_outline), findsOneWidget);
      });
    }
  }

  group('sent report card', () {
    late ReportRepository repository;
    late ReportFlowController controller;
    setUp(() {
      repository = fakeRepository();
      controller =
          ReportFlowController(
              repository: repository,
              location: FakeLocation(null),
              photos: FakePhotos(),
            )
            ..submitState = SubmitState.done
            ..result = Report.fromJson(reportJson(status: 'pending'));
    });
    tearDown(() {
      controller.dispose();
      repository.local.dispose();
    });

    Future<void> pumpOpener(WidgetTester tester, List<Object?> exits) =>
        tester.pumpWidget(
          Provider<ReportRepository>.value(
            value: repository,
            child: MaterialApp(
              home: Builder(
                builder: (context) => Scaffold(
                  body: TextButton(
                    onPressed: () async => exits.add(
                      await Navigator.of(context).push<Object?>(
                        MaterialPageRoute(
                          builder: (_) => Scaffold(
                            body: SingleChildScrollView(
                              child: ResultView(controller: controller),
                            ),
                          ),
                        ),
                      ),
                    ),
                    child: const Text('open'),
                  ),
                ),
              ),
            ),
          ),
        );

    testWidgets('shows the report card with its actions', (tester) async {
      final exits = <Object?>[];
      await pumpOpener(tester, exits);
      await tester.tap(find.text('open'));
      await tester.pumpAndSettle();
      expect(find.byType(ReportTile), findsOneWidget);
      expect(find.text('Referencia: 11111111'), findsOneWidget);
      // The screen offers its own share button instead of the tile's.
      expect(find.byTooltip('Compartir reporte'), findsNothing);
      final mine = find.text('Ver en Mis reportes');
      await tester.ensureVisible(mine);
      await tester.tap(mine);
      await tester.pumpAndSettle();
      expect(exits, [ReportFlowExit.myReports]);
    });

    testWidgets('share copies the text when no share sheet exists', (
      tester,
    ) async {
      const share = MethodChannel('org.aldia/share');
      final messenger = tester.binding.defaultBinaryMessenger;
      String? copied;
      messenger.setMockMethodCallHandler(share, (_) async => false);
      messenger.setMockMethodCallHandler(SystemChannels.platform, (call) async {
        if (call.method == 'Clipboard.setData') {
          copied = (call.arguments as Map)['text'] as String?;
        }
        return null;
      });
      addTearDown(() {
        messenger.setMockMethodCallHandler(share, null);
        messenger.setMockMethodCallHandler(SystemChannels.platform, null);
      });
      await pumpOpener(tester, []);
      await tester.tap(find.text('open'));
      await tester.pumpAndSettle();
      final button = find.text('Compartir');
      await tester.ensureVisible(button);
      await tester.tap(button);
      await tester.pumpAndSettle();
      expect(copied, contains(controller.result!.id));
      expect(find.text('Texto copiado'), findsOneWidget);
    });

    testWidgets('rejected reports keep the correction view', (tester) async {
      controller.result = Report.fromJson(reportJson(status: 'rejected'));
      await pumpOpener(tester, []);
      await tester.tap(find.text('open'));
      await tester.pumpAndSettle();
      expect(find.byType(ReportTile), findsNothing);
      expect(find.text('Ver en Mis reportes'), findsNothing);
      expect(find.text('Compartir'), findsNothing);
    });
  });

  for (final state in [
    SubmitState.queued,
    SubmitState.manualSaved,
    SubmitState.followed,
    SubmitState.done,
  ]) {
    testWidgets('$state without an accepted send does not celebrate', (
      tester,
    ) async {
      final repository = fakeRepository();
      addTearDown(repository.local.dispose);
      final controller = ReportFlowController(
        repository: repository,
        location: FakeLocation(null),
        photos: FakePhotos(),
      )..submitState = state;
      if (state == SubmitState.done) {
        controller.result = Report.fromJson(reportJson(status: 'rejected'));
      }
      addTearDown(controller.dispose);
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: SingleChildScrollView(
              child: ResultView(controller: controller),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(
        find.descendant(
          of: find.byType(ResultView),
          matching: find.byType(ScaleTransition),
        ),
        findsNothing,
      );
      expect(haptics, isEmpty);
    });
  }

  for (final linked in [false, true]) {
    testWidgets(
      'rejected duplicates use ${linked ? 'linked report' : 'nearby suggestions'} and can be followed',
      (tester) async {
        const suggestedId = '22222222-2222-4222-8222-222222222222';
        final requests = <Uri>[];
        final client = MockClient((request) async {
          requests.add(request.url);
          final report = reportJson(id: suggestedId);
          return http.Response(
            jsonEncode(
              linked
                  ? report
                  : {
                      'items': [report],
                    },
            ),
            200,
          );
        });
        addTearDown(client.close);
        final repository = ReportRepository(
          api: ApiClient(client: client, baseUrl: 'http://api.test/api'),
          store: MemoryStore(),
        );
        addTearDown(repository.local.dispose);
        final controller =
            ReportFlowController(
                repository: repository,
                location: FakeLocation(null),
                photos: FakePhotos(),
              )
              ..categoryId = 'pothole'
              ..position = const LatLng(14, -90)
              ..submitState = SubmitState.done
              ..result = Report.fromJson({
                ...reportJson(
                  status: 'rejected',
                  checks: [
                    {
                      'name': 'duplicate',
                      'passed': false,
                      'detail': 'synthetic duplicate',
                    },
                  ],
                ),
                if (linked) 'duplicate_of': suggestedId,
              });
        addTearDown(controller.dispose);
        await tester.pumpWidget(
          Provider<ReportRepository>.value(
            value: repository,
            child: MaterialApp(
              home: Scaffold(
                body: SingleChildScrollView(
                  child: ResultView(controller: controller),
                ),
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();
        expect(requests, hasLength(1));
        expect(
          requests.single.path,
          linked ? '/api/reports/$suggestedId' : '/api/reports/nearby',
        );
        final follow = find.text(S.followReport);
        await tester.ensureVisible(follow);
        await tester.tap(follow);
        await tester.pumpAndSettle();
        expect(controller.submitState, SubmitState.followed);
        expect(controller.result!.id, suggestedId);
        expect(repository.local.follows(suggestedId), isTrue);
      },
    );
  }

  testWidgets('related report failure can be retried successfully', (
    tester,
  ) async {
    const suggestedId = '22222222-2222-4222-8222-222222222222';
    var nearbyCalls = 0;
    final client = MockClient((request) async {
      if (request.url.path.endsWith('/reports/nearby')) {
        nearbyCalls++;
        if (nearbyCalls == 1) return http.Response('{}', 500);
        return http.Response(
          jsonEncode({
            'items': [reportJson(id: suggestedId)],
          }),
          200,
        );
      }
      return http.Response(jsonEncode(reportJson()), 200);
    });
    addTearDown(client.close);
    final repository = ReportRepository(
      api: ApiClient(client: client, baseUrl: 'http://api.test/api'),
      store: MemoryStore(),
    );
    addTearDown(repository.local.dispose);
    final controller =
        ReportFlowController(
            repository: repository,
            location: FakeLocation(null),
            photos: FakePhotos(),
          )
          ..categoryId = 'pothole'
          ..position = const LatLng(14, -90)
          ..submitState = SubmitState.done
          ..result = Report.fromJson({
            ...reportJson(
              status: 'rejected',
              checks: [
                {'name': 'duplicate', 'passed': false, 'detail': 'duplicate'},
              ],
            ),
          });
    addTearDown(controller.dispose);
    await tester.pumpWidget(
      Provider<ReportRepository>.value(
        value: repository,
        child: MaterialApp(
          home: Scaffold(
            body: SingleChildScrollView(
              child: ResultView(controller: controller),
            ),
          ),
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(
      find.text('No se pudieron cargar los reportes relacionados.'),
      findsOneWidget,
    );
    await tester.tap(find.text('Reintentar'));
    await tester.pumpAndSettle();
    expect(nearbyCalls, 2);
    expect(
      find.text('No se pudieron cargar los reportes relacionados.'),
      findsNothing,
    );
    expect(
      find.text('No hay reportes relacionados disponibles.'),
      findsNothing,
    );
  });
}
