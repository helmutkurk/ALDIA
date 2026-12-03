import 'dart:convert';

import 'package:aldia_app/data/api_client.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:latlong2/latlong.dart';

void main() {
  for (final hour in [5, 6]) {
    test('Guatemala day at $hour UTC and the full area total', () async {
      late Uri seen;
      final client = MockClient((request) async {
        seen = request.url;
        return http.Response(jsonEncode({'items': [], 'total': 137}), 200);
      });
      addTearDown(client.close);
      final api = ApiClient(client: client, baseUrl: 'http://api.test/api');
      final total = await api.reportsTodayCount(
        southWest: const LatLng(14.5, -90.6),
        northEast: const LatLng(14.7, -90.4),
        now: DateTime.utc(2026, 12, 2, hour),
      );
      expect(total, 137);
      expect(seen.path, '/api/reports');
      expect(seen.queryParameters, {
        'bbox': '-90.6,14.5,-90.4,14.7',
        'created_from': hour == 5 ? '2026-12-01' : '2026-12-02',
        'created_to': hour == 5 ? '2026-12-01' : '2026-12-02',
        'limit': '1',
      });
    });
  }

  for (final total in [null, -1, 1.5, '7']) {
    test('missing or invalid total stays unknown ($total)', () async {
      final client = MockClient(
        (_) async =>
            http.Response(jsonEncode({'items': [], 'total': ?total}), 200),
      );
      addTearDown(client.close);
      expect(
        await ApiClient(client: client).reportsTodayCount(
          southWest: const LatLng(14.5, -90.6),
          northEast: const LatLng(14.7, -90.4),
          now: DateTime.utc(2026, 12, 2),
        ),
        isNull,
      );
    });
  }
}
