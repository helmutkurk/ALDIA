import 'package:aldia_app/app.dart';
import 'package:aldia_app/core/app_preferences.dart';
import 'package:aldia_app/services/location_service.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:latlong2/latlong.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../support/fakes.dart';
import '../../support/offline_tiles.dart';

/// Location whose permission state the open-time prompt can read.
class _PermissionLocation
    implements LocationService, LocationDiagnostics, LocationPermissionCheck {
  _PermissionLocation({required this.canAsk});

  bool canAsk;
  int located = 0;

  @override
  Future<bool> canAskPermission() async => canAsk;

  @override
  Future<LocationFix> locate() async {
    located++;
    return const LocationFix(position: LatLng(14.6, -90.5));
  }

  @override
  Future<LatLng?> currentPosition() async => (await locate()).position;

  @override
  Future<void> openSettings() async {}
}

const _title = 'Usa tu ubicación';

void main() {
  late SharedPreferences storage;
  late AppPreferences preferences;

  setUp(() async {
    SharedPreferences.setMockInitialValues({
      // The Inicio tour is covered by coach_marks_test.dart.
      '${AppPreferences.coachMarksKeyPrefix}home': true,
    });
    storage = await SharedPreferences.getInstance();
    preferences = AppPreferences(preferences: storage);
  });
  tearDown(() => preferences.dispose());

  Future<void> open(
    WidgetTester tester,
    LocationService location, {
    AppPreferences? restarted,
  }) async {
    if (restarted != null) addTearDown(restarted.dispose);
    await tester.pumpWidget(
      AldiaApp(
        repository: fakeRepository(),
        location: location,
        photos: FakePhotos(),
        tileProvider: OfflineTileProvider(),
        preferences: restarted ?? preferences,
      ),
    );
    await tester.pumpAndSettle();
  }

  testWidgets('Continuar asks for the location once and is remembered', (
    tester,
  ) async {
    final location = _PermissionLocation(canAsk: true);
    await open(tester, location);
    expect(find.text(_title), findsOneWidget);
    expect(location.located, 0, reason: 'no system dialog before Continuar');

    await tester.tap(find.text('Continuar'));
    await tester.pumpAndSettle();
    expect(find.text(_title), findsNothing);
    expect(location.located, 1);
    expect(storage.getBool(AppPreferences.locationPromptKey), isTrue);

    // A new start does not ask again, even without permission.
    await tester.pumpWidget(const SizedBox.shrink());
    await open(
      tester,
      location,
      restarted: AppPreferences(preferences: storage),
    );
    expect(find.text(_title), findsNothing);
  });

  testWidgets('Ahora no closes without asking and is remembered', (
    tester,
  ) async {
    final location = _PermissionLocation(canAsk: true);
    await open(tester, location);
    await tester.tap(find.text('Ahora no'));
    await tester.pumpAndSettle();
    expect(find.text(_title), findsNothing);
    expect(location.located, 0);
    expect(preferences.locationPromptDone, isTrue);
    expect(storage.getBool(AppPreferences.locationPromptKey), isTrue);
  });

  testWidgets('no prompt when the permission is granted or blocked', (
    tester,
  ) async {
    final location = _PermissionLocation(canAsk: false);
    await open(tester, location);
    expect(find.text(_title), findsNothing);
    expect(location.located, 0);
    expect(preferences.locationPromptDone, isTrue);
  });

  testWidgets('the prompt reads in English', (tester) async {
    await preferences.setLanguage('en');
    await open(tester, _PermissionLocation(canAsk: true));
    expect(find.text('Use your location'), findsOneWidget);
    expect(find.text('Continue'), findsOneWidget);
    expect(find.text('Not now'), findsOneWidget);
  });
}
