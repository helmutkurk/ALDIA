import 'dart:convert';

import 'package:aldia_app/data/api_client.dart';
import 'package:aldia_app/data/report_repository.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

import '../support/fakes.dart';

import 'package:aldia_app/data/local_citizen_store.dart';
import 'package:aldia_app/data/report.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../widgets/harness.dart';

void main() {
  test(
    'own changes persist until Mis reportes opens, independently of notices',
    () async {
      SharedPreferences.setMockInitialValues({});
      final prefs = await SharedPreferences.getInstance();
      final store = LocalCitizenStore(preferences: prefs);
      final open = Report.fromJson(stateJson('nuevo'));
      final fixed = Report.fromJson(stateJson('resuelto'));
      await store.registerOwnIds([open.id]);
      await store.observe([open]);
      expect(store.changedOwnIds, isEmpty);
      await store.markMineSeen([open]);
      await store.observe([fixed]);
      await store.observe([fixed]);
      expect(store.changedOwnIds, {open.id});
      final restored = LocalCitizenStore(preferences: prefs);
      expect(restored.changedOwnIds, {open.id});
      await restored.markMineOpened();
      expect(restored.changedOwnIds, isEmpty);
      expect(restored.notices, hasLength(1));
      expect(LocalCitizenStore(preferences: prefs).changedOwnIds, isEmpty);
      await restored.observe([open]);
      expect(restored.changedOwnIds, {open.id});
      await restored.clear();
      final cleared = LocalCitizenStore(preferences: prefs);
      expect(cleared.changedOwnIds, isEmpty);
      expect(cleared.owns(open.id), isFalse);
    },
  );

  test('followed reports do not badge own reports; stale displayed states do not hide newer changes', () async {
    final store = LocalCitizenStore();
    final own = Report.fromJson(stateJson('nuevo'));
    final followed = Report.fromJson(stateJson('nuevo', id: mainId));
    await store.registerOwnIds([own.id]);
    await store.setFollow(followed.id, true);
    await store.observe([own, followed]);
    await store.observe([Report.fromJson(stateJson('resuelto', id: mainId))]);
    expect(store.changedOwnIds, isEmpty);
    await store.observe([Report.fromJson(stateJson('en_proceso'))]);
    await store.markMineSeen([own]);
    expect(store.changedOwnIds, {own.id});
  });

  test('following subscribes the local inbox; unfollowing keeps authored reports separate', () async {
    var state = 'nuevo';
    final authored = MemoryStore();
    final repository = ReportRepository(
      api: ApiClient(
        client: MockClient(
          (request) async => http.Response(jsonEncode(stateJson(state)), 200),
        ),
        baseUrl: 'http://api.test/api',
      ),
      store: authored,
    );
    final report = Report.fromJson(stateJson(state));
    await repository.follow(report);
    expect(authored.saved, isEmpty);
    state = 'en_proceso';
    expect(await repository.mine(), hasLength(1));
    expect(repository.local.notices.single.state, 'en_proceso');
    await repository.local.setFollow(report.id, false);
    expect(await repository.mine(), isEmpty);
    await authored.add(report.id);
    expect(await repository.mine(), hasLength(1));
  });

  test('state baseline is quiet; one changed state survives restart with local follows', () async {
    SharedPreferences.setMockInitialValues({});
    final prefs = await SharedPreferences.getInstance();
    final store = LocalCitizenStore(preferences: prefs);
    final open = Report.fromJson(stateJson('nuevo'));
    final fixed = Report.fromJson(stateJson('resuelto'));
    await store.observe([open]);
    expect(store.notices, isEmpty);
    await store.setFollow(open.id, true);
    await store.observe([fixed]);
    await store.observe([fixed]);
    final restored = LocalCitizenStore(preferences: prefs);
    expect(restored.notices.single.state, 'resuelto');
    expect(restored.follows(open.id), isTrue);
    await restored.clear();
    final cleared = LocalCitizenStore(preferences: prefs);
    expect(cleared.notices, isEmpty);
    expect(cleared.follows(open.id), isFalse);
  });
}
