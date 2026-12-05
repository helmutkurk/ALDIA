import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'package:aldia_app/data/api_client.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:latlong2/latlong.dart';

import '../support/fake_auth.dart';
import '../support/fakes.dart';

void main() {
  for (final body in [
    '',
    'null',
    '[]',
    '{}',
    '{"items":null}',
    '<html>Unavailable</html>',
  ]) {
    test('invalid API bodies surface a recoverable error: $body', () async {
      final client = MockClient((_) async => http.Response(body, 200));
      addTearDown(client.close);
      final api = ApiClient(
        client: client,
        auth: FakeCitizenAuth(signedIn: true),
      );
      final invalid = throwsA(
        isA<ApiException>().having(
          (e) => e.message,
          'message',
          contains('respuesta inválida'),
        ),
      );
      await expectLater(api.listReports(), invalid);
      await expectLater(api.getReport('id'), invalid);
      await expectLater(api.citizenReports(), invalid);
      if (body != '[]') {
        await expectLater(
          api.nearbyReports(position: const LatLng(1, 2), category: 'pothole'),
          invalid,
        );
      }
      await expectLater(
        api.clusters(
          southWest: const LatLng(1, 2),
          northEast: const LatLng(2, 3),
          zoom: 16,
        ),
        invalid,
      );
    });
  }

  test('malformed report fields become API errors at the boundary', () async {
    final client = MockClient(
      (_) async => http.Response(
        jsonEncode({
          'items': [reportJson()..['captured_at'] = 'yesterday'],
          'total': 1,
        }),
        200,
      ),
    );
    addTearDown(client.close);
    await expectLater(
      ApiClient(client: client).listReports(),
      throwsA(isA<ApiException>()),
    );
  });

  test(
    'network and timeout errors use actionable Spanish without raw details',
    () async {
      for (final error in [
        http.ClientException('internal socket details'),
        TimeoutException('internal details'),
      ]) {
        final client = MockClient((_) async => throw error);
        addTearDown(client.close);
        await expectLater(
          ApiClient(client: client).listReports(),
          throwsA(
            isA<ApiException>()
                .having((e) => e.retryable, 'retryable', isTrue)
                .having(
                  (e) => e.message,
                  'message',
                  isNot(contains('internal')),
                ),
          ),
        );
      }
    },
  );

  test(
    'uploads have a separate deadline including response streaming',
    () async {
      final response = Completer<http.Response>();
      final client = MockClient((_) => response.future);
      addTearDown(client.close);
      final api = ApiClient(
        client: client,
        requestTimeout: Duration.zero,
        uploadTimeout: const Duration(seconds: 1),
      );
      final sending = api.createReport(
        photoBytes: Uint8List(1),
        filename: 'photo.jpg',
        category: 'pothole',
        position: const LatLng(1, 2),
        capturedAt: DateTime.utc(2026),
      );
      await Future<void>.delayed(const Duration(milliseconds: 5));
      response.complete(http.Response(jsonEncode(reportJson()), 201));
      expect((await sending).id, reportJson()['id']);
    },
  );

  test(
    'HTTP failures classify retries and never expose proxy bodies',
    () async {
      for (final status in [401, 403, 404, 409, 413, 415, 422, 429, 500, 503]) {
        final client = MockClient(
          (_) async => http.Response('<html>proxy failure</html>', status),
        );
        addTearDown(client.close);
        await expectLater(
          ApiClient(client: client).listReports(),
          throwsA(
            isA<ApiException>()
                .having((e) => e.statusCode, 'status', status)
                .having(
                  (e) => e.retryable,
                  'retryable',
                  status == 429 || status >= 500,
                )
                .having((e) => e.message, 'message', isNot(contains('HTTP'))),
          ),
        );
      }
    },
  );
}
