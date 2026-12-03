import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:provider/provider.dart';

import '../../core/config.dart';
import '../../core/strings.dart';
import '../../core/theme.dart';
import '../../data/report.dart';
import '../../data/report_repository.dart';
import '../../services/location_service.dart';
import 'report_map_widgets.dart';

/// A passive glimpse of the area; the whole card opens Explorar.
class HomeMapPreview extends StatefulWidget {
  const HomeMapPreview({super.key, required this.onExplore});

  final VoidCallback onExplore;

  @override
  State<HomeMapPreview> createState() => _HomeMapPreviewState();
}

class _HomeMapPreviewState extends State<HomeMapPreview> {
  final _map = MapController();
  late final Future<LatLng> _center;
  List<Report> _reports = const [];
  bool _failed = false;
  int? _today;

  @override
  void initState() {
    super.initState();
    _center = _lastCenter();
  }

  Future<LatLng> _lastCenter() async {
    final location = context.read<LocationService?>();
    if (location case final LastKnownLocation known) {
      try {
        return await known.lastKnownPosition() ?? AppConfig.defaultCenter;
      } catch (_) {
        // A missing passive fix should leave Inicio usable without permission.
      }
    }
    return AppConfig.defaultCenter;
  }

  Future<void> _loadArea() async {
    final bounds = _map.camera.visibleBounds;
    await Future.wait([_loadReports(bounds), _loadToday(bounds)]);
  }

  Future<void> _loadReports(LatLngBounds bounds) async {
    try {
      final page = await context.read<ReportRepository>().nearby(
        southWest: bounds.southWest,
        northEast: bounds.northEast,
      );
      if (mounted) setState(() => _reports = page.items);
    } catch (_) {
      if (mounted) setState(() => _failed = true);
    }
  }

  Future<void> _loadToday(LatLngBounds bounds) async {
    try {
      final total = await context.read<ReportRepository>().reportsTodayCount(
        southWest: bounds.southWest,
        northEast: bounds.northEast,
      );
      if (mounted) setState(() => _today = total);
    } catch (_) {
      // Unknown totals stay hidden; pins and navigation remain usable.
    }
  }

  @override
  void dispose() {
    _map.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      Semantics(
        container: true,
        button: true,
        label: S.of(context).text('Mapa de reportes cercanos. Abrir Explorar'),
        onTap: widget.onExplore,
        excludeSemantics: true,
        child: Card(
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            onTap: widget.onExplore,
            child: Column(
              children: [
                SizedBox(
                  height: 180,
                  child: ExcludeFocus(
                    child: IgnorePointer(
                      child: FutureBuilder<LatLng>(
                        future: _center,
                        builder: (context, center) => center.hasData
                            ? _buildMap(context, center.data!)
                            : Center(
                                child: Text(
                                  S.of(context).text('Cargando mapa…'),
                                ),
                              ),
                      ),
                    ),
                  ),
                ),
                Padding(
                  padding: EdgeInsets.all(AldiaSpace.m),
                  child: Row(
                    children: [
                      Expanded(
                        child: Text(
                          S.of(context).text('Ver reportes cercanos'),
                        ),
                      ),
                      Icon(Icons.chevron_right),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
      if (_failed)
        Padding(
          padding: EdgeInsets.only(top: AldiaSpace.s),
          child: Text(
            S.of(context).text('No se pudieron cargar los reportes cercanos.'),
          ),
        ),
      if (_today case final total? when total > 0)
        Padding(
          padding: const EdgeInsets.only(top: AldiaSpace.m),
          child: Text(
            S.of(context).reportsToday(total),
            textAlign: TextAlign.center,
          ),
        ),
    ],
  );

  Widget _buildMap(BuildContext context, LatLng center) => Stack(
    children: [
      FlutterMap(
        mapController: _map,
        options: MapOptions(
          initialCenter: center,
          initialZoom: AppConfig.defaultZoom,
          interactionOptions: const InteractionOptions(
            flags: InteractiveFlag.none,
          ),
          onMapReady: _loadArea,
        ),
        children: [
          TileLayer(
            urlTemplate: AppConfig.tileUrl,
            tileProvider: context.read<TileProvider>(),
            userAgentPackageName: AppConfig.userAgentPackage,
          ),
          MarkerLayer(
            markers: [
              for (final report in _reports)
                Marker(
                  point: report.position,
                  width: 104,
                  height: 72,
                  child: StatePin(report: report, onTap: widget.onExplore),
                ),
            ],
          ),
        ],
      ),
      Positioned(
        left: AldiaSpace.xs,
        right: AldiaSpace.xs,
        bottom: AldiaSpace.xs,
        child: Align(
          alignment: Alignment.centerRight,
          child: ColoredBox(
            color: Theme.of(context).colorScheme.surface,
            child: Padding(
              padding: const EdgeInsets.all(2),
              child: Text(
                '© OpenStreetMap contributors',
                textAlign: TextAlign.right,
                style: Theme.of(context).textTheme.bodySmall,
              ),
            ),
          ),
        ),
      ),
    ],
  );
}
