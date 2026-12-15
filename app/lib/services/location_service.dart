import 'package:geolocator/geolocator.dart';
import 'package:latlong2/latlong.dart';

abstract class LocationService {
  Future<LatLng?> currentPosition();
}

/// A passive location lookup that never requests permission or a new GPS fix.
abstract interface class LastKnownLocation {
  Future<LatLng?> lastKnownPosition();
}

enum LocationIssue { denied, deniedForever, serviceOff, unavailable }

class LocationFix {
  const LocationFix({this.position, this.accuracy, this.at, this.issue});
  final LatLng? position;
  final double? accuracy;
  final DateTime? at;
  final LocationIssue? issue;
}

/// Optional richer platform capability; simple v0.1 fakes remain supported.
abstract interface class LocationDiagnostics {
  Future<LocationFix> locate();
  Future<void> openSettings();
}

/// Reads the permission state without showing the system dialog.
abstract interface class LocationPermissionCheck {
  /// True when the app has no permission yet but may still ask for it.
  Future<bool> canAskPermission();
}

class GeolocatorLocationService
    implements
        LocationService,
        LocationDiagnostics,
        LastKnownLocation,
        LocationPermissionCheck {
  const GeolocatorLocationService();

  @override
  Future<LatLng?> lastKnownPosition() async {
    try {
      final position = await Geolocator.getLastKnownPosition();
      return position == null
          ? null
          : LatLng(position.latitude, position.longitude);
    } catch (_) {
      return null;
    }
  }

  @override
  Future<LatLng?> currentPosition() async => (await locate()).position;

  @override
  Future<bool> canAskPermission() async {
    try {
      return await Geolocator.checkPermission() == LocationPermission.denied;
    } catch (_) {
      return false;
    }
  }

  @override
  Future<void> openSettings() async {
    if (!await Geolocator.isLocationServiceEnabled()) {
      await Geolocator.openLocationSettings();
    } else {
      await Geolocator.openAppSettings();
    }
  }

  @override
  Future<LocationFix> locate() async {
    try {
      if (!await Geolocator.isLocationServiceEnabled()) {
        return const LocationFix(issue: LocationIssue.serviceOff);
      }
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.deniedForever) {
        return const LocationFix(issue: LocationIssue.deniedForever);
      }
      if (permission == LocationPermission.denied) {
        return const LocationFix(issue: LocationIssue.denied);
      }
      final position = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
          timeLimit: Duration(seconds: 10),
        ),
      );
      return LocationFix(
        position: LatLng(position.latitude, position.longitude),
        accuracy: position.accuracy,
        at: position.timestamp,
      );
    } catch (_) {
      return const LocationFix(issue: LocationIssue.unavailable);
    }
  }
}
