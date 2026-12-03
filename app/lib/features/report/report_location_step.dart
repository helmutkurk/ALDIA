import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:provider/provider.dart';

import '../../core/config.dart';
import '../../core/strings.dart';
import '../../services/connectivity_service.dart';
import '../../services/location_service.dart';
import '../../widgets/map_layers_button.dart';
import '../../widgets/neutral_map_pin.dart';
import 'address_search.dart';
import 'report_flow_widgets.dart';
import '../../widgets/aldia_banner.dart';
import 'report_flow_controller.dart';

class LocationStep extends StatefulWidget {
  const LocationStep({super.key, required this.controller});
  final ReportFlowController controller;
  @override
  State<LocationStep> createState() => _LocationStepState();
}

class _LocationStepState extends State<LocationStep> {
  final _map = MapController();
  bool _showAccuracy = true;
  bool _mapReady = false;
  bool _tilesFailed = false;
  late LatLng _lastSyncedPosition;

  @override
  void initState() {
    super.initState();
    _lastSyncedPosition = widget.controller.position;
  }

  @override
  void didUpdateWidget(covariant LocationStep oldWidget) {
    super.didUpdateWidget(oldWidget);
    final position = widget.controller.position;
    if (position != _lastSyncedPosition) {
      _lastSyncedPosition = position;
      if (_mapReady) _map.move(position, _map.camera.zoom);
    }
  }

  @override
  void dispose() {
    _map.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.controller;
    final issue = switch (c.locationIssue) {
      LocationIssue.denied => S.of(context).locationDenied,
      LocationIssue.deniedForever => S.of(context).locationDeniedForever,
      LocationIssue.serviceOff => S.of(context).locationServiceOff,
      LocationIssue.unavailable => S.of(context).locationUnavailable,
      null => null,
    };
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        AddressSearch(
          onSelected: (address) =>
              c.setPosition(address.position, label: address.label),
        ),
        const SizedBox(height: 12),
        Text(
          S.of(context).locationHint,
          style: Theme.of(context).textTheme.bodyMedium
              ?.copyWith(color: Theme.of(context).colorScheme.onSurfaceVariant),
        ),
        const SizedBox(height: 12),
        _OfflineMapNotice(
          connectivity: context.read<ConnectivityService?>(),
          tilesFailed: _tilesFailed,
        ),
        Container(
          decoration: BoxDecoration(
            color: Theme.of(context).colorScheme.surface,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(
              color: Theme.of(context).colorScheme.outlineVariant,
            ),
          ),
          clipBehavior: Clip.antiAlias,
          child: SizedBox(
            height: 260,
            child: Semantics(
              label: S.of(context).pinAlternative,
              child: FlutterMap(
                mapController: _map,
                options: MapOptions(
                  initialCenter: c.position,
                  initialZoom: 16,
                  onMapReady: () => _mapReady = true,
                  onTap: (_, point) => c.setPosition(point),
                ),
                children: [
                  TileLayer(
                    urlTemplate: AppConfig.tileUrl,
                    tileProvider: context.read<TileProvider>(),
                    userAgentPackageName: AppConfig.userAgentPackage,
                    errorTileCallback: (_, _, _) {
                      if (!_tilesFailed && mounted) {
                        setState(() => _tilesFailed = true);
                      }
                    },
                  ),
                  if (_showAccuracy &&
                      c.accuracy != null &&
                      c.gpsPosition != null)
                    CircleLayer(
                      circles: [
                        CircleMarker(
                          point: c.gpsPosition!,
                          radius: c.accuracy!,
                          useRadiusInMeter: true,
                          color: Theme.of(context).colorScheme.primary
                              .withValues(alpha: .15),
                          borderColor: Theme.of(context).colorScheme.primary,
                          borderStrokeWidth: 2,
                        ),
                      ],
                    ),
                  MarkerLayer(
                    markers: [
                      Marker(
                        point: c.position,
                        width: 48,
                        height: 48,
                        child: const NeutralMapPin(
                          size: 48,
                          child: Icon(Icons.location_on_outlined),
                        ),
                      ),
                    ],
                  ),
                  Align(
                    alignment: Alignment.topRight,
                    child: Card(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          MapLayersButton(
                            overlay: S.of(context).text('Precisión del GPS'),
                            visible: _showAccuracy,
                            onChanged: (value) =>
                                setState(() => _showAccuracy = value),
                          ),
                          IconButton(
                            tooltip: S.of(context).text('Acercar mapa'),
                            onPressed: !_mapReady
                                ? null
                                : () => _map.move(
                                    _map.camera.center,
                                    (_map.camera.zoom + 1).clamp(3, 19),
                                  ),
                            icon: const Icon(Icons.add),
                          ),
                          IconButton(
                            tooltip: S.of(context).text('Alejar mapa'),
                            onPressed: !_mapReady
                                ? null
                                : () => _map.move(
                                    _map.camera.center,
                                    (_map.camera.zoom - 1).clamp(3, 19),
                                  ),
                            icon: const Icon(Icons.remove),
                          ),
                          IconButton(
                            tooltip: S.of(context).useMyLocation,
                            onPressed: c.locating ? null : c.useMyLocation,
                            icon: const Icon(Icons.my_location),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
        const SizedBox(height: 8),
        Text(
          S.of(context).text('© OpenStreetMap contributors · búsqueda y mapa'),
          style: Theme.of(context).textTheme.bodySmall
              ?.copyWith(color: Theme.of(context).colorScheme.onSurfaceVariant),
        ),
        if (c.locating) FlowNotice(S.of(context).locating),
        if (issue != null) FlowNotice(issue, kind: BannerKind.warning),
        if (c.locationIssue == LocationIssue.deniedForever)
          OutlinedButton(
            onPressed: c.openLocationSettings,
            child: Text(S.of(context).openSettings),
          ),
        if (c.accuracy != null) Text(S.of(context).accuracy(c.accuracy!)),
        if ((c.accuracy ?? 0) > 50)
          FlowNotice(S.of(context).poorAccuracy, kind: BannerKind.warning),
        TextButton.icon(
          onPressed: c.locating ? null : c.useMyLocation,
          icon: const Icon(Icons.my_location),
          label: Text(S.of(context).useMyLocation),
        ),
      ],
    );
  }
}

/// Explains a blank map: without a connection the tiles do not load, but the
/// GPS still places the point.
class _OfflineMapNotice extends StatelessWidget {
  const _OfflineMapNotice({
    required this.connectivity,
    required this.tilesFailed,
  });
  final ConnectivityService? connectivity;
  final bool tilesFailed;

  @override
  Widget build(BuildContext context) {
    final service = connectivity;
    if (service == null) {
      return tilesFailed
          ? FlowNotice(S.of(context).mapOffline, kind: BannerKind.warning)
          : const SizedBox.shrink();
    }
    return StreamBuilder<bool>(
      stream: service.changes,
      initialData: service.isOnline,
      builder: (context, snapshot) => snapshot.data == false || tilesFailed
          ? FlowNotice(S.of(context).mapOffline, kind: BannerKind.warning)
          : const SizedBox.shrink(),
    );
  }
}
