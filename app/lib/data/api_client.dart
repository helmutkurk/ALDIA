import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'package:http/http.dart' as http;
import 'package:latlong2/latlong.dart';

import '../core/config.dart';
import '../core/categories.dart';
import 'report.dart';
import 'cluster_query.dart';
import '../services/identity_services.dart';

class ApiException implements Exception {
  const ApiException(this.message, {this.statusCode});

  final String message;
  final int? statusCode;

  bool get retryable =>
      statusCode == null ||
      statusCode == 408 ||
      statusCode == 429 ||
      (statusCode! >= 500 && statusCode! < 600);

  @override
  String toString() => 'ApiException($statusCode): $message';
}

/// Thin client for the Aldia API. Contract: documentation/api-contract.md.
class ApiClient {
  ApiClient({
    required this._client,
    String? baseUrl,
    this.auth = const NoopAuthService(),
    this.requestTimeout = AppConfig.requestTimeout,
    this.uploadTimeout = AppConfig.uploadTimeout,
  }) : _baseUrl = (baseUrl ?? AppConfig.apiBaseUrl).replaceAll(
         RegExp(r'/+$'),
         '',
       );

  final AuthService auth;
  final http.Client _client;
  final String _baseUrl;
  final Duration requestTimeout;
  final Duration uploadTimeout;

  T _decode<T>(String body, T Function(Object?) parse) {
    try {
      return parse(jsonDecode(body));
    } on FormatException {
      throw const ApiException(
        'El servidor devolvió una respuesta inválida. Inténtalo de nuevo.',
      );
    } on TypeError {
      throw const ApiException(
        'El servidor devolvió una respuesta inválida. Inténtalo de nuevo.',
      );
    }
  }

  /// Absolute URL of a photo path such as `/api/reports/<id>/photo`.
  String photoUrl(String photoPath) {
    if (Uri.parse(photoPath).hasScheme) return photoPath;
    final uri = Uri.parse(_baseUrl);
    return uri.replace(path: photoPath, query: null).toString();
  }

  /// Only attach credentials to photo endpoints on the configured API origin.
  Map<String, String> photoHeaders(String url) {
    final target = Uri.tryParse(url);
    final base = Uri.parse(_baseUrl);
    if (target == null ||
        !const ['http', 'https'].contains(target.scheme) ||
        !target.hasAuthority ||
        target.origin != base.origin ||
        target.userInfo.isNotEmpty ||
        !RegExp(r'^/api/reports/[0-9a-fA-F-]{36}/(photo|thumbnail)$')
            .hasMatch(target.path)) {
      return const {};
    }
    return auth.authorizationHeaders;
  }

  Future<int?> resolvedCount() async => _decode(
    await _send(() => _client.get(Uri.parse('$_baseUrl/stats'))),
    (decoded) {
      final json = decoded as Map<String, Object?>;
      final value =
          json['resueltos'] ??
          (json['by_resolution'] as Map<String, Object?>?)?['fixed'];
      return value is num ? value.toInt() : null;
    },
  );

  /// The filtered list total avoids counting only the newest page of reports.
  Future<int?> reportsTodayCount({
    required LatLng southWest,
    required LatLng northEast,
    required DateTime now,
  }) async {
    // Guatemala is UTC-6 all year, independent of the device's time zone.
    final day = now.toUtc().subtract(const Duration(hours: 6));
    final date = day.toIso8601String().substring(0, 10);
    final uri = Uri.parse('$_baseUrl/reports').replace(
      queryParameters: {
        'bbox':
            '${southWest.longitude},${southWest.latitude},${northEast.longitude},${northEast.latitude}',
        'created_from': date,
        'created_to': date,
        'limit': '1',
      },
    );
    return _decode(await _send(() => _client.get(uri)), (decoded) {
      final json = decoded as Map<String, Object?>;
      final total = json['total'];
      return total is int && total >= 0 ? total : null;
    });
  }

  Future<List<ReportCategory>> categories() async => _decode(
    await _send(() => _client.get(Uri.parse('$_baseUrl/categories'))),
    (decoded) => (decoded as List<Object?>)
        .map((e) => ReportCategory.fromJson(e as Map<String, Object?>))
        .toList(),
  );

  Future<ReportPage> listReports({
    LatLng? southWest,
    LatLng? northEast,
    int limit = 100,
    int offset = 0,
    String? state,
    String? stateGroup,
    String? category,
  }) async {
    final query = <String, String>{
      'limit': '$limit',
      if (offset > 0) 'offset': '$offset',
      'state': ?state,
      'state_group': ?stateGroup,
      'category': ?category,
    };
    if (southWest != null && northEast != null) {
      query['bbox'] =
          '${southWest.longitude},${southWest.latitude},${northEast.longitude},${northEast.latitude}';
    }
    final uri = Uri.parse('$_baseUrl/reports').replace(queryParameters: query);
    final body = await _send(() => _client.get(uri));
    return _decode(body, (decoded) {
      final json = decoded as Map<String, Object?>;
      final items = [
        for (final e in json['items'] as List<Object?>)
          Report.fromJson(e as Map<String, Object?>),
      ];
      return ReportPage(
        items: items,
        total: (json['total'] as num?)?.toInt() ?? offset + items.length,
      );
    });
  }

  Future<List<Report>> nearbyReports({
    required LatLng position,
    required String category,
  }) async {
    final uri = Uri.parse('$_baseUrl/reports/nearby').replace(
      queryParameters: {
        'lat': '${position.latitude}',
        'lon': '${position.longitude}',
        'category': category,
        'radius_m': '150',
      },
    );
    return _decode(await _send(() => _client.get(uri)), (decoded) {
      final items = decoded is List<Object?>
          ? decoded
          : (decoded as Map<String, Object?>)['items'] as List<Object?>;
      return items
          .map(
            (e) => Report.fromJson(
              Map<String, Object?>.from(e as Map<Object?, Object?>),
            ),
          )
          .toList();
    });
  }

  Future<List<ReportCluster>> clusters({
    required LatLng southWest,
    required LatLng northEast,
    required double zoom,
  }) async {
    final uri = Uri.parse('$_baseUrl/reports/clusters').replace(
      queryParameters: clusterQueryParameters(
        southWest: southWest,
        northEast: northEast,
        zoom: zoom,
      ),
    );
    return _decode(await _send(() => _client.get(uri)), (decoded) {
      final body = decoded as Map<String, Object?>;
      return (body['clusters'] as List<Object?>)
          .map(
            (e) => ReportCluster.fromJson(
              Map<String, Object?>.from(e as Map<Object?, Object?>),
            ),
          )
          .toList();
    });
  }

  Future<Report> getReport(String id) async {
    final body = await _send(
      () => _client.get(Uri.parse('$_baseUrl/reports/$id')),
    );
    return _decode(
      body,
      (json) => Report.fromJson(json as Map<String, Object?>),
    );
  }

  Future<List<Report>> citizenReports() async {
    if (!auth.isSignedIn) return const [];
    final reports = <Report>[];
    var offset = 0;
    while (true) {
      final uri = Uri.parse('$_baseUrl/citizens/me/reports')
          .replace(queryParameters: {'limit': '100', 'offset': '$offset'});
      final body = await _send(
        () => _client.get(uri, headers: auth.authorizationHeaders),
      );
      final page = _decode(body, (decoded) {
        final data = decoded as Map<String, Object?>;
        final items = (data['items'] as List<Object?>)
            .map(
              (e) => Report.fromJson(
                Map<String, Object?>.from(e as Map<Object?, Object?>),
              ),
            )
            .toList();
        return ReportPage(items: items, total: data['total'] as int);
      });
      reports.addAll(page.items);
      offset += page.items.length;
      if (page.items.isEmpty || offset >= page.total) break;
    }
    return reports;
  }

  Future<Report> createReport({
    required Uint8List photoBytes,
    required String filename,
    required String category,
    required LatLng position,
    required DateTime capturedAt,
    String? note,
    String? idempotencyKey,
  }) async {
    final request =
        http.MultipartRequest('POST', Uri.parse('$_baseUrl/reports'))
          ..fields['category'] = category
          ..fields['latitude'] = position.latitude.toString()
          ..fields['longitude'] = position.longitude.toString()
          ..fields['captured_at'] = capturedAt.toUtc().toIso8601String()
          ..files.add(
            http.MultipartFile.fromBytes(
              'photo',
              photoBytes,
              filename: filename,
            ),
          );
    request.headers.addAll(auth.authorizationHeaders);
    if (idempotencyKey != null) {
      request.headers['Idempotency-Key'] = idempotencyKey;
    }
    if (note != null && note.trim().isNotEmpty) {
      request.fields['note'] = note.trim();
    }
    final body = await _send(() async {
      final streamed = await _client.send(request);
      return http.Response.fromStream(streamed);
    }, timeout: uploadTimeout);
    return _decode(
      body,
      (json) => Report.fromJson(json as Map<String, Object?>),
    );
  }

  Future<String> _send(
    Future<http.Response> Function() call, {
    Duration? timeout,
  }) async {
    try {
      final response = await call().timeout(timeout ?? requestTimeout);
      if (response.statusCode >= 200 && response.statusCode < 300) {
        return utf8.decode(response.bodyBytes);
      }
      if (response.statusCode == 401 && auth.isSignedIn) {
        // A rotated/revoked device token must offer verification on the next try.
        try {
          await auth.signOut();
        } catch (_) {}
      }
      throw ApiException(
        _errorMessage(response),
        statusCode: response.statusCode,
      );
    } on ApiException {
      rethrow;
    } on TimeoutException {
      throw const ApiException(
        'La conexión tardó demasiado. Inténtalo de nuevo cuando tengas mejor señal.',
      );
    } on FormatException {
      throw const ApiException(
        'El servidor devolvió una respuesta inválida. Inténtalo de nuevo.',
      );
    } on Exception {
      throw const ApiException(
        'No hay conexión. Revisa tu internet e inténtalo de nuevo.',
      );
    }
  }

  String _errorMessage(http.Response response) => switch (response.statusCode) {
    401 => 'Tu sesión venció. Vuelve a iniciar sesión para enviar el reporte.',
    403 => 'No tienes permiso para realizar esta acción.',
    404 => 'El reporte ya no está disponible.',
    409 => 'El reporte cambió. Revisa los datos antes de enviarlo de nuevo.',
    413 => 'La foto es demasiado grande. Toma otra foto e inténtalo de nuevo.',
    415 => 'No se pudo leer la foto. Toma otra foto e inténtalo de nuevo.',
    422 => 'Revisa la foto, la ubicación y la categoría antes de enviar.',
    429 =>
      'Hay demasiadas solicitudes. Espera un momento e inténtalo de nuevo.',
    >= 500 =>
      'El servidor no está disponible. Inténtalo de nuevo en unos minutos.',
    _ => 'No se pudo completar la solicitud. Inténtalo de nuevo.',
  };
}
