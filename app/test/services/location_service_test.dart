import 'package:aldia_app/services/location_service.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:geolocator/geolocator.dart';

class _LocationPlatform extends GeolocatorPlatform {
  bool serviceEnabled = true;
  int appSettings = 0;
  int locationSettings = 0;

  @override
  Future<bool> isLocationServiceEnabled() async => serviceEnabled;

  @override
  Future<bool> openAppSettings() async {
    appSettings++;
    return true;
  }

  @override
  Future<bool> openLocationSettings() async {
    locationSettings++;
    return true;
  }
}

void main() {
  test('settings opens the GPS switch when services are off', () async {
    final previous = GeolocatorPlatform.instance;
    final platform = _LocationPlatform()..serviceEnabled = false;
    GeolocatorPlatform.instance = platform;
    addTearDown(() => GeolocatorPlatform.instance = previous);
    await const GeolocatorLocationService().openSettings();
    expect(platform.locationSettings, 1);
    expect(platform.appSettings, 0);
  });

  test('settings opens app permissions when GPS is already on', () async {
    final previous = GeolocatorPlatform.instance;
    final platform = _LocationPlatform();
    GeolocatorPlatform.instance = platform;
    addTearDown(() => GeolocatorPlatform.instance = previous);
    await const GeolocatorLocationService().openSettings();
    expect(platform.appSettings, 1);
    expect(platform.locationSettings, 0);
  });
}
