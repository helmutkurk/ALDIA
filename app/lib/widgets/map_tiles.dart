import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:provider/provider.dart';

import '../core/config.dart';
import '../services/connectivity_service.dart';

/// Each mounted layer owns its network provider: TileLayer closes it on dispose.
/// Tests can still inject a provider that never accesses the network.
class MapTiles extends StatefulWidget {
  const MapTiles({super.key, this.onError, this.onReload});

  final ErrorTileCallBack? onError;
  final VoidCallback? onReload;

  @override
  State<MapTiles> createState() => _MapTilesState();
}

class _MapTilesState extends State<MapTiles> with WidgetsBindingObserver {
  late TileProvider _provider;
  StreamSubscription<bool>? _connectivity;
  bool _failed = false;
  int _generation = 0;

  TileProvider _newProvider() =>
      context.read<TileProvider?>() ?? NetworkTileProvider();

  @override
  void initState() {
    super.initState();
    _provider = _newProvider();
    WidgetsBinding.instance.addObserver(this);
    _connectivity = context.read<ConnectivityService?>()?.changes.listen((
      online,
    ) {
      if (online) _reloadFailed();
    });
  }

  void _reloadFailed() {
    if (!mounted || !_failed) return;
    setState(() {
      _provider = _newProvider();
      _generation++;
      _failed = false;
    });
    widget.onReload?.call();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) _reloadFailed();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    unawaited(_connectivity?.cancel());
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => TileLayer(
    key: ValueKey(_generation),
    urlTemplate: AppConfig.tileUrl,
    tileProvider: _provider,
    userAgentPackageName: AppConfig.userAgentPackage,
    evictErrorTileStrategy: EvictErrorTileStrategy.notVisible,
    errorTileCallback: (tile, error, stack) {
      _failed = true;
      widget.onError?.call(tile, error, stack);
    },
  );
}
