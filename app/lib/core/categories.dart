import 'package:flutter/material.dart';

import 'strings.dart';

/// Report category. Ids are the contract ids (documentation/api-contract.md).
/// The final MVP list depends on what the verifier can recognize in photos.
class ReportCategory {
  const ReportCategory(
    this.id,
    this.label,
    this.icon, {
    this.group = 'espacio_publico',
  });

  factory ReportCategory.fromJson(Map<String, Object?> json) => ReportCategory(
    json['id'] as String,
    json['label'] as String,
    categoryById(json['id'] as String).icon,
    group: json['group'] as String? ?? 'espacio_publico',
  );

  final String group;

  final String id;
  final String label;

  String labelFor(BuildContext context) {
    final strings = S.of(context);
    if (!strings.isEnglish) return label;
    final canonical = categoryById(id).label;
    return canonical == id ? label : strings.text(canonical);
  }

  final IconData icon;
}

const List<ReportCategory> reportCategories = [
  ReportCategory(
    'accessibility',
    'Accesibilidad (rampas, bordillos)',
    Icons.accessible,
    group: 'movilidad',
  ),
  ReportCategory(
    'sidewalk',
    'Banqueta en mal estado',
    Icons.directions_walk,
    group: 'movilidad',
  ),
  ReportCategory('pothole', 'Bache', Icons.warning_amber, group: 'movilidad'),
  ReportCategory('graffiti', 'Grafiti', Icons.brush),
  ReportCategory(
    'open_drain',
    'Tragante abierto',
    Icons.water_drop,
    group: 'servicios',
  ),
  ReportCategory(
    'street_light',
    'Lámpara (poste de luz) dañada',
    Icons.lightbulb_outline,
    group: 'servicios',
  ),
];

ReportCategory categoryById(String id) {
  return reportCategories.firstWhere(
    (c) => c.id == id,
    orElse: () => ReportCategory(id, id, Icons.help_outline),
  );
}

String categoryGroupLabel(
  String group, {
  LocalizedStrings strings = const LocalizedStrings('es'),
}) => strings.text(switch (group) {
  'movilidad' => 'Movilidad',
  'espacio_publico' => 'Espacio público',
  'servicios' => 'Servicios',
  _ => group,
});
