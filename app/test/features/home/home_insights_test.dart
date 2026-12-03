import 'dart:async';
import 'dart:convert';

import 'package:aldia_app/core/config.dart';
import 'package:aldia_app/core/theme.dart';
import 'package:aldia_app/data/api_client.dart';
import 'package:aldia_app/data/report_repository.dart';
import 'package:aldia_app/features/home/home_map_preview.dart';
import 'package:aldia_app/features/home/home_screen.dart';
import 'package:aldia_app/features/home/report_map_view.dart';
import 'package:aldia_app/services/location_service.dart';
import 'package:aldia_app/widgets/neutral_map_pin.dart';
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:latlong2/latlong.dart';
import 'package:provider/provider.dart';

import '../../support/fakes.dart';
import '../../widgets/harness.dart';

class _PassiveLocation implements LocationService, LastKnownLocation {
  _PassiveLocation(this.point, {this.fail = false});
  final LatLng? point;
  final bool fail;
  int activeCalls = 0;

  @override
  Future<LatLng?> lastKnownPosition() async {
    if (fail) throw StateError('unavailable');
    return point;
  }

  @override
  Future<LatLng?> currentPosition() async {
    activeCalls++;
    return point;
  }
}

void main() {
  testWidgets('Inicio info button opens the three-part explanation', (
    tester,
  ) async {
    await tester.pumpWidget(
      harness(home: const HomeScreen(), repository: repositoryWith()),
    );
    await tester.pumpAndSettle();
    final info = find.byTooltip('Cómo funciona AlDía');
    expect(find.bySemanticsLabel('Cómo funciona AlDía'), findsOneWidget);
    expect(tester.getSize(info).width, greaterThanOrEqualTo(48));
    expect(tester.getSize(info).height, greaterThanOrEqualTo(48));
    await tester.tap(info);
    await tester.pumpAndSettle();
    for (final part in ['Reportar', 'Explorar / mapa', 'Mis reportes']) {
      expect(
        find.descendant(
          of: find.byType(BottomSheet),
          matching: find.text(part),
        ),
        findsOneWidget,
      );
    }
    await tester.ensureVisible(find.text('Cerrar'));
    await tester.tap(find.text('Cerrar'));
    await tester.pumpAndSettle();
    expect(find.byType(BottomSheet), findsNothing);
  });

  testWidgets('tapping the map card opens the existing Explorar map', (
    tester,
  ) async {
    await tester.pumpWidget(
      harness(home: const HomeScreen(), repository: repositoryWith()),
    );
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.byType(HomeMapPreview));
    await tester.pumpAndSettle();
    final card = find.bySemanticsLabel(
      'Mapa de reportes cercanos. Abrir Explorar',
    );
    await tester.ensureVisible(card);
    await tester.tap(card);
    await tester.pumpAndSettle();
    expect(find.byType(MapView), findsOneWidget);
    expect(find.text('Mapa'), findsOneWidget);
    expect(find.byType(HomeMapPreview), findsNothing);
  });

  for (final dark in [false, true]) {
    testWidgets('passive location, real pins and no gestures (dark: $dark)', (
      tester,
    ) async {
      const point = LatLng(14.62, -90.52);
      final location = _PassiveLocation(point);
      final requests = <Uri>[];
      await tester.pumpWidget(
        harness(
          repository: repositoryWith(
            list: [
              stateJson(
                'resuelto',
                extra: {
                  'latitude': point.latitude,
                  'longitude': point.longitude,
                },
              ),
            ],
            requests: requests,
          ),
          home: Theme(
            data: dark ? buildDarkTheme() : buildTheme(),
            child: Provider<LocationService>.value(
              value: location,
              child: Scaffold(body: HomeMapPreview(onExplore: () {})),
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();
      final map = tester.widget<FlutterMap>(find.byType(FlutterMap));
      expect(map.options.initialCenter, point);
      expect(map.options.interactionOptions.flags, InteractiveFlag.none);
      expect(find.byType(StatusMapPin), findsOneWidget);
      expect(find.text('Resuelto'), findsOneWidget);
      expect(location.activeCalls, 0);
      expect(
        requests.where((u) => u.queryParameters['bbox'] != null),
        hasLength(2),
      );
      final tiles = tester.widget<TileLayer>(find.byType(TileLayer));
      expect(tiles.urlTemplate, AppConfig.tileUrl);
      await tester.drag(find.byType(FlutterMap), const Offset(80, 20));
      await tester.pumpAndSettle();
      expect(map.mapController!.camera.center, point);
    });
  }

  for (final fail in [false, true]) {
    testWidgets('city fallback without a last fix (failure: $fail)', (
      tester,
    ) async {
      final location = _PassiveLocation(null, fail: fail);
      await tester.pumpWidget(
        harness(
          repository: repositoryWith(),
          home: Provider<LocationService>.value(
            value: location,
            child: Scaffold(body: HomeMapPreview(onExplore: () {})),
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(
        tester
            .widget<FlutterMap>(find.byType(FlutterMap))
            .options
            .initialCenter,
        AppConfig.defaultCenter,
      );
      expect(location.activeCalls, 0);
    });
  }

  for (final total in [null, 0, 137, 'unavailable']) {
    testWidgets('today line uses a known total only ($total)', (tester) async {
      final response = Completer<http.Response>();
      final client = MockClient((request) async {
        if (request.url.queryParameters.containsKey('created_from')) {
          return response.future;
        }
        return http.Response(jsonEncode({'items': [], 'total': 0}), 200);
      });
      addTearDown(client.close);
      final repository = ReportRepository(
        api: ApiClient(client: client, baseUrl: 'http://api.test/api'),
        store: MemoryStore(),
      );
      addTearDown(repository.local.dispose);
      await tester.pumpWidget(
        harness(
          repository: repository,
          home: Scaffold(body: HomeMapPreview(onExplore: () {})),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.textContaining('Hoy se reportaron'), findsNothing);
      response.complete(
        total == 'unavailable'
            ? http.Response('{}', 503)
            : http.Response(jsonEncode({'items': [], 'total': total}), 200),
      );
      await tester.pumpAndSettle();
      if (total is int) {
        expect(
          find.text('Hoy se reportaron $total problemas en su zona'),
          findsOneWidget,
        );
      } else {
        expect(find.textContaining('Hoy se reportaron'), findsNothing);
      }
      expect(
        find.bySemanticsLabel('Mapa de reportes cercanos. Abrir Explorar'),
        findsOneWidget,
      );
    });
  }
}
