import '../../core/strings.dart';

import 'dart:async';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../core/text_x.dart';
import '../../services/geocoder_service.dart';
import 'report_flow_widgets.dart';

/// Explicit, debounced demo geocoding; stale responses never replace new input.
class AddressSearch extends StatefulWidget {
  const AddressSearch({super.key, required this.onSelected});
  final ValueChanged<AddressResult> onSelected;
  @override
  State<AddressSearch> createState() => _AddressSearchState();
}

class _AddressSearchState extends State<AddressSearch> {
  final _search = TextEditingController();
  Timer? _debounce;
  int _generation = 0;
  bool _searching = false;
  String? _searchMessage;
  List<AddressResult> _addresses = const [];

  void _searchAddress() {
    _debounce?.cancel();
    final generation = ++_generation;
    final query = _search.text.trim();
    if (query.length < 3) {
      setState(
        () => _searchMessage = S
            .of(context)
            .text('Escribe al menos tres letras de la dirección.'),
      );
      return;
    }
    // Only an explicit Search/Enter triggers the demo's public geocoder.
    _debounce = Timer(const Duration(milliseconds: 450), () async {
      final geocoder = context.read<GeocoderService?>();
      setState(() {
        _searching = true;
        _searchMessage = null;
      });
      try {
        final results = await geocoder?.search(query) ?? <AddressResult>[];
        if (!mounted || generation != _generation) return;
        setState(() {
          _addresses = results;
          _searching = false;
          _searchMessage = results.isEmpty
              ? S
                    .of(context)
                    .text(
                      'No encontramos esa dirección. Prueba con calle y municipio o elige el punto en el mapa.',
                    )
              : null;
        });
      } catch (_) {
        if (!mounted || generation != _generation) return;
        setState(() {
          _searching = false;
          _searchMessage = S
              .of(context)
              .text(
                'No se pudo buscar la dirección. Puedes elegir el punto en el mapa.',
              );
        });
      }
    });
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _search.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      TextField(
        controller: _search,
        style: Theme.of(context).textTheme.bodyLarge,
        decoration: InputDecoration(
          labelText: S.of(context).text('Buscar dirección'),
          hintText: S.of(context).text('Calle y municipio'),
          prefixIcon: Icon(Icons.search),
        ),
        textInputAction: TextInputAction.search,
        onSubmitted: (_) => _searchAddress(),
        onChanged: (_) {
          _debounce?.cancel();
          _generation++;
          setState(() {
            _addresses = const [];
            _searchMessage = null;
            _searching = false;
          });
        },
      ),
      const SizedBox(height: 8),
      TextButton.icon(
        onPressed: _searchAddress,
        icon: const Icon(Icons.search),
        label: Text(S.of(context).text('Buscar dirección en el mapa')),
      ),
      if (_addresses.isNotEmpty) const SizedBox(height: 12),
      if (_searching) const LinearProgressIndicator(),
      if (_searchMessage != null) FlowNotice(_searchMessage!),
      if (_addresses.isNotEmpty)
        Container(
          decoration: BoxDecoration(
            color: Theme.of(context).colorScheme.surface,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(
              color: Theme.of(context).colorScheme.outlineVariant,
            ),
          ),
          clipBehavior: Clip.antiAlias,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              for (var index = 0; index < _addresses.length; index++) ...[
                if (index > 0)
                  Divider(
                    height: 1,
                    thickness: 1,
                    color: Theme.of(context).colorScheme.outlineVariant,
                  ),
                Material(
                  color: Theme.of(context).colorScheme.surface,
                  child: ListTile(
                    minTileHeight: 56,
                    contentPadding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 12,
                    ),
                    leading: const Icon(Icons.place_outlined, size: 24),
                    title: Text(
                      _addresses[index].label.orPlaceholder(),
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                    onTap: () {
                      widget.onSelected(_addresses[index]);
                      setState(() => _addresses = const []);
                      FocusScope.of(context).unfocus();
                    },
                  ),
                ),
              ],
            ],
          ),
        ),
    ],
  );
}
