import 'package:flutter/material.dart';

import '../../core/strings.dart';
import '../../data/report.dart';
import '../../widgets/aldia_banner.dart';
import '../../widgets/report_tile.dart';
import '../../widgets/routes.dart';
import '../detail/report_detail_screen.dart';
import 'report_flow_controller.dart';
import 'report_flow_widgets.dart';

/// "¿Es este tu reporte?": open reports near the pin in the chosen category.
/// Shown only when the nearby lookup found matches.
class DuplicatesStep extends StatelessWidget {
  const DuplicatesStep({super.key, required this.controller});
  final ReportFlowController controller;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      FlowNotice(S.of(context).duplicatesHelp),
      if (controller.followError)
        FlowNotice(
          S
              .of(context)
              .text('No se pudo guardar el seguimiento. Inténtalo de nuevo.'),
          kind: BannerKind.error,
        ),
      for (final report in controller.duplicateMatches ?? const <Report>[])
        DuplicateMatch(report: report, controller: controller),
    ],
  );
}

/// An existing report with a "Seguir este reporte" action that ends the flow.
class DuplicateMatch extends StatelessWidget {
  const DuplicateMatch({
    super.key,
    required this.report,
    required this.controller,
  });
  final Report report;
  final ReportFlowController controller;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      const SizedBox(height: 16),
      ReportTile(
        report: report,
        onTap: () {
          FocusManager.instance.primaryFocus?.unfocus();
          AldiaRoute.open(context, ReportDetailScreen(report: report));
        },
      ),
      const SizedBox(height: 8),
      OutlinedButton(
        onPressed: controller.following
            ? null
            : () => controller.follow(report),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.favorite_border),
            const SizedBox(width: 8),
            Flexible(child: Text(S.of(context).followReport)),
          ],
        ),
      ),
    ],
  );
}
