import 'dart:async';
import 'dart:convert';

import 'package:aldia_app/core/config.dart';
import 'package:aldia_app/core/strings.dart';
import 'package:aldia_app/core/theme.dart';
import 'package:aldia_app/data/api_client.dart';
import 'package:aldia_app/data/report_repository.dart';
import 'package:aldia_app/features/home/home_map_preview.dart';
import 'package:aldia_app/features/home/home_screen.dart';
import 'package:aldia_app/features/home/report_map_view.dart';
import 'package:aldia_app/features/onboarding/onboarding_screen.dart';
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
  testWidgets('Inicio has one app-bar info button that opens the full guide', (
    tester,
  ) async {
    await tester.pumpWidget(
      harness(home: const HomeScreen(), repository: repositoryWith()),
    );
    await tester.pumpAndSettle();
    final info = find.byTooltip(S.onboardingInfo);
    expect(info, findsOneWidget);
    expect(find.widgetWithIcon(IconButton, Icons.info_outline), findsOneWidget);
    expect(
      find.descendant(of: find.byType(AppBar), matching: info),
      findsOneWidget,
    );
    expect(find.text('Tu ciudad, AlDía'), findsOneWidget);
    expect(find.byTooltip('Cómo funciona AlDía'), findsNothing);
    expect(tester.getSize(info).width, greaterThanOrEqualTo(48));
    expect(tester.getSize(info).height, greaterThanOrEqualTo(48));
    await tester.tap(info);
    await tester.pumpAndSettle();
    expect(find.byType(OnboardingScreen), findsOneWidget);
    expect(find.text(S.onboardingTitles.first), findsOneWidget);
    expect(find.text(S.onboardingBodies.first), findsOneWidget);
    expect(find.text('Cómo funciona AlDía'), findsNothing);
    expect(find.byType(BottomSheet), findsNothing);
    await tester.tap(find.text(S.onboardingSkip));
    await tester.pumpAndSettle();
    expect(find.byType(OnboardingScreen), findsNothing);
    expect(info, findsOneWidget);
  });

  for (final (theme, asset) in [
    (buildTheme(), 'assets/brand/aldia-wordmark-on-light.png'),
    (buildDarkTheme(), 'assets/brand/aldia-wordmark-on-dark.png'),
  ]) {
    testWidgets(
      'Inicio shows the AlDía wordmark in the app bar for ${theme.brightness.name} '
      'and opens Explorar only from the map preview',
      (tester) async {
        await tester.pumpWidget(
          harness(
            home: const HomeScreen(),
            repository: repositoryWith(),
            theme: theme,
          ),
        );
        await tester.pumpAndSettle();
        final logo = find.byWidgetPredicate(
          (w) =>
              w is Image &&
              w.image is AssetImage &&
              (w.image as AssetImage).assetName == asset,
        );
        expect(logo, findsOneWidget);
        expect(
          find.descendant(of: find.byType(AppBar), matching: logo),
          findsOneWidget,
        );
        expect(tester.widget<Image>(logo).semanticLabel, S.appName);
        expect(find.byIcon(Icons.location_city_outlined), findsOneWidget);
        expect(find.text('Explorar mi ciudad'), findsNothing);
        expect(find.text('Ver reportes cercanos'), findsOneWidget);
      },
    );
  }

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

  for (final total in [null, 0, 1, 2, 137, 'unavailable']) {
    testWidgets('today line uses a positive known total only ($total)', (
      tester,
    ) async {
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
      expect(find.textContaining('Hoy se report'), findsNothing);
      response.complete(
        total == 'unavailable'
            ? http.Response('{}', 503)
            : http.Response(jsonEncode({'items': [], 'total': total}), 200),
      );
      await tester.pumpAndSettle();
      if (total is int && total > 0) {
        final expected = switch (total) {
          1 => 'Hoy se reportó 1 problema en tu zona',
          2 => 'Hoy se reportaron 2 problemas en tu zona',
          _ => S.reportsToday(total),
        };
        expect(find.text(expected), findsOneWidget);
      } else {
        expect(find.textContaining('Hoy se report'), findsNothing);
      }
      expect(
        find.bySemanticsLabel('Mapa de reportes cercanos. Abrir Explorar'),
        findsOneWidget,
      );
    });
  }
}
