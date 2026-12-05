import 'dart:async';

import 'package:aldia_app/widgets/map_tiles.dart';
import 'package:aldia_app/services/connectivity_service.dart';
import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';

import '../support/offline_tiles.dart';

class _Connectivity implements ConnectivityService {
  final events = StreamController<bool>.broadcast(sync: true);
  @override
  bool get isOnline => true;
  @override
  Stream<bool> get changes => events.stream;
  @override
  Future<void> initialize() async {}
  @override
  void dispose() => unawaited(events.close());
}

class _TileImage extends Fake implements TileImage {}

class _RecordingTiles extends OfflineTileProvider {
  int requests = 0;
  @override
  ImageProvider getImage(TileCoordinates coordinates, TileLayer options) {
    requests++;
    return super.getImage(coordinates, options);
  }
}

void main() {
  testWidgets('failed visible tiles reload on reconnection without panning', (
    tester,
  ) async {
    final connectivity = _Connectivity();
    addTearDown(connectivity.dispose);
    final tiles = _RecordingTiles();
    var reloads = 0;
    await tester.pumpWidget(
      MultiProvider(
        providers: [
          Provider<TileProvider>.value(value: tiles),
          Provider<ConnectivityService>.value(value: connectivity),
        ],
        child: MaterialApp(
          home: FlutterMap(children: [MapTiles(onReload: () => reloads++)]),
        ),
      ),
    );
    await tester.pumpAndSettle();
    final initial = tiles.requests;
    final layer = tester.widget<TileLayer>(find.byType(TileLayer));
    layer.errorTileCallback!(
      _TileImage(),
      StateError('synthetic tile failure'),
      null,
    );
    connectivity.events.add(true);
    await tester.pumpAndSettle();
    expect(tiles.requests, greaterThan(initial));
    expect(reloads, 1);
    connectivity.events.add(true);
    await tester.pumpAndSettle();
    expect(reloads, 1);
  });

  testWidgets('each map owns a provider and rebuilding keeps it alive', (
    tester,
  ) async {
    Widget host({bool first = true}) => Provider<TileProvider?>.value(
      value: null,
      child: MaterialApp(
        home: Column(
          children: [
            if (first)
              const SizedBox(
                key: ValueKey('first'),
                height: 100,
                child: FlutterMap(children: [MapTiles()]),
              ),
            const SizedBox(
              key: ValueKey('second'),
              height: 100,
              child: FlutterMap(children: [MapTiles()]),
            ),
          ],
        ),
      ),
    );
    await tester.pumpWidget(host());
    final layers = tester
        .widgetList<TileLayer>(find.byType(TileLayer))
        .toList();
    expect(layers, hasLength(2));
    final remaining = layers.last.tileProvider;
    expect(layers.first.tileProvider, isNot(same(remaining)));
    await tester.pumpWidget(host(first: false));
    expect(
      tester.widget<TileLayer>(find.byType(TileLayer)).tileProvider,
      same(remaining),
    );
    await tester.pumpWidget(const SizedBox.shrink());
  });
}
