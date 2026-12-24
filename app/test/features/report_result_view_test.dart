import 'dart:convert';

import 'package:aldia_app/core/strings.dart';
import 'package:aldia_app/data/api_client.dart';
import 'package:aldia_app/data/report.dart';
import 'package:aldia_app/data/report_repository.dart';
import 'package:aldia_app/features/report/report_flow_controller.dart';
import 'package:aldia_app/features/report/report_result_view.dart';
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
        Widget result({required bool disableAnimations}) => MaterialApp(
          home: MediaQuery(
            data: MediaQueryData(disableAnimations: disableAnimations),
            child: Scaffold(body: ResultView(controller: controller)),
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
                'state': 'rechazado_verificador',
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
        // A duplicate is not a photo problem.
        expect(find.text('Falta ajustar la foto'), findsNothing);
        expect(find.text(S.resultDuplicateHelp), findsOneWidget);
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
