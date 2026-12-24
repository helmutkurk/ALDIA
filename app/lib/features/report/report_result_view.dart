import 'dart:async';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../core/categories.dart';
import '../../core/strings.dart';
import '../../data/report.dart';
import '../../data/report_repository.dart';
import '../../services/haptics.dart';
import '../../services/share_service.dart';
import '../../widgets/report_tile.dart';
import '../../widgets/routes.dart';
import '../../widgets/status_chips.dart';
import '../detail/report_detail_screen.dart';
import 'report_flow_widgets.dart';
import 'report_flow_controller.dart';

/// What the report flow asks its opener to do after it closes.
enum ReportFlowExit {
  /// Show the «Mis reportes» tab.
  myReports,
}

class ResultView extends StatelessWidget {
  const ResultView({super.key, required this.controller});
  final ReportFlowController controller;
  @override
  Widget build(BuildContext context) {
    final c = controller;
    final report = c.result;
    final rejected =
        c.submitState == SubmitState.done && report?.status == 'rejected';
    final sent = c.submitState == SubmitState.done && !rejected;
    final icon = switch (c.submitState) {
      SubmitState.queued => Icons.cloud_upload_outlined,
      SubmitState.manualSaved => Icons.edit_note,
      SubmitState.followed => Icons.favorite_border,
      SubmitState.done when rejected => Icons.info_outline,
      _ => Icons.check_circle_outline,
    };
    final scheme = Theme.of(context).colorScheme;
    final iconBackground = rejected
        ? scheme.errorContainer
        : scheme.primaryContainer;
    final iconForeground = rejected
        ? scheme.onErrorContainer
        : scheme.onPrimaryContainer;
    final resultIcon = Container(
      width: 72,
      height: 72,
      decoration: BoxDecoration(
        color: iconBackground,
        borderRadius: BorderRadius.circular(16),
      ),
      alignment: Alignment.center,
      child: ExcludeSemantics(
        child: Icon(icon, size: 32, color: iconForeground),
      ),
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Center(
          child:
              c.submitState == SubmitState.done && report != null && !rejected
              ? _SendCelebration(key: ValueKey(report.id), child: resultIcon)
              : resultIcon,
        ),
        const SizedBox(height: 24),
        if (c.submitState == SubmitState.queued)
          FlowNotice(S.of(context).waitingNetworkHelp),
        if (c.submitState == SubmitState.manualSaved)
          FlowNotice(S.of(context).manualSaved),
        if (c.following || c.followError)
          Semantics(
            liveRegion: true,
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: c.following
                  ? Row(
                      children: [
                        SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        ),
                        SizedBox(width: 8),
                        Flexible(
                          child: Text(
                            S.of(context).text('Guardando seguimiento…'),
                          ),
                        ),
                      ],
                    )
                  : Text(
                      S
                          .of(context)
                          .text(
                            'No se pudo guardar el seguimiento. Inténtalo de nuevo.',
                          ),
                    ),
            ),
          ),
        if (report != null) ...[
          Text(
            S.of(context).reference(report.id),
            style: Theme.of(context).textTheme.bodySmall
                ?.copyWith(color: scheme.onSurfaceVariant),
          ),
          const SizedBox(height: 12),
          if (sent)
            ReportTile(
              report: report,
              showActions: false,
              onTap: () {
                FocusManager.instance.primaryFocus?.unfocus();
                AldiaRoute.open(context, ReportDetailScreen(report: report));
              },
            )
          else
            StatusChips(report: report),
          if (report.status == 'pending') ...[
            const SizedBox(height: 16),
            FlowNotice(S.of(context).pendingHelp),
          ],
          if (report.status == 'rejected') ...[
            const SizedBox(height: 16),
            if (c.photo != null)
              ClipRRect(
                borderRadius: BorderRadius.circular(12),
                child: Container(
                  height: 140,
                  color: scheme.surfaceContainerLow,
                  alignment: Alignment.center,
                  child: Image.memory(
                    c.photo!.bytes,
                    height: 140,
                    fit: BoxFit.contain,
                    semanticLabel: S.of(context).photoAlternative,
                    errorBuilder: (_, _, _) => const Icon(Icons.photo),
                  ),
                ),
              ),
            if (c.photo != null) const SizedBox(height: 16),
            if (report.verification != null)
              ChecksList(
                verification: report.verification!,
                category: categoryById(report.category).labelFor(context),
              ),
            if (report.verification?.checks.any(
                  (v) => v.name == 'duplicate' && !v.passed,
                ) ==
                true)
              _DuplicateResult(controller: c),
            OutlinedButton(
              onPressed: c.retakePhoto,
              child: Text(S.of(context).retakePhoto),
            ),
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: () => c.edit(FlowStep.category),
              child: Text(S.of(context).changeCategory),
            ),
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: () => c.edit(FlowStep.location),
              child: Text(S.of(context).adjustLocation),
            ),
            if (c.canManualReview) ...[
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: c.saveForManualReview,
                child: Text(S.of(context).manualReview),
              ),
            ],
          ],
        ],
        if (sent && report != null) ...[
          const SizedBox(height: 16),
          OutlinedButton.icon(
            onPressed: () => Navigator.pop(context, ReportFlowExit.myReports),
            icon: const Icon(Icons.inbox_outlined),
            label: Text(S.of(context).text('Ver en Mis reportes')),
          ),
          const SizedBox(height: 8),
          OutlinedButton.icon(
            onPressed: () => _share(context, report),
            icon: const Icon(Icons.share_outlined),
            label: Text(S.of(context).text('Compartir')),
          ),
        ],
        const SizedBox(height: 24),
        FilledButton(
          onPressed: () => Navigator.pop(context),
          child: Text(S.of(context).close),
        ),
      ],
    );
  }

  /// Native share when the platform offers it, otherwise the share text is
  /// copied to the clipboard.
  Future<void> _share(BuildContext context, Report report) async {
    final strings = S.of(context);
    final messenger = ScaffoldMessenger.of(context);
    try {
      final shared = await ShareService.shareReport(
        report.id,
        strings: strings,
      );
      if (shared) return;
      unawaited(HapticsHelper.success());
      messenger.showSnackBar(
        SnackBar(content: Text(strings.text('Texto copiado'))),
      );
    } catch (_) {
      messenger.showSnackBar(
        SnackBar(
          content: Text(
            strings.text(
              'No se pudo compartir el reporte. Inténtalo de nuevo.',
            ),
          ),
        ),
      );
    }
  }
}

/// A single, quiet pulse acknowledges delivery, including pending verification.
class _SendCelebration extends StatefulWidget {
  const _SendCelebration({super.key, required this.child});
  final Widget child;

  @override
  State<_SendCelebration> createState() => _SendCelebrationState();
}

class _SendCelebrationState extends State<_SendCelebration>
    with SingleTickerProviderStateMixin {
  late final _animation = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 560),
  );
  late final _scale = TweenSequence<double>([
    TweenSequenceItem(
      tween: Tween(
        begin: 0.94,
        end: 1.08,
      ).chain(CurveTween(curve: Curves.easeOut)),
      weight: 45,
    ),
    TweenSequenceItem(
      tween: Tween(
        begin: 1.08,
        end: 1.0,
      ).chain(CurveTween(curve: Curves.easeInOut)),
      weight: 55,
    ),
  ]).animate(_animation);
  bool _started = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final reducedMotion = MediaQuery.disableAnimationsOf(context);
    if (!_started) {
      _started = true;
      unawaited(HapticsHelper.success());
      if (!reducedMotion) _animation.forward();
    }
    if (reducedMotion) {
      _animation.stop();
      _animation.value = 1;
    }
  }

  @override
  void dispose() {
    _animation.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => MediaQuery.disableAnimationsOf(context)
      ? widget.child
      : ScaleTransition(scale: _scale, child: widget.child);
}

class _DuplicateResult extends StatefulWidget {
  const _DuplicateResult({required this.controller});
  final ReportFlowController controller;
  @override
  State<_DuplicateResult> createState() => _DuplicateResultState();
}

class _DuplicateResultState extends State<_DuplicateResult> {
  late Future<List<Report>> _future;
  @override
  void initState() {
    super.initState();
    _future = _load();
  }

  Future<List<Report>> _load() {
    final c = widget.controller;
    final repo = context.read<ReportRepository>();
    final duplicateId = c.result?.duplicateOf;
    return duplicateId != null
        ? repo.get(duplicateId).then((report) => [report])
        : repo.duplicates(c.position, c.categoryId!);
  }

  @override
  Widget build(BuildContext context) => FutureBuilder<List<Report>>(
    future: _future,
    builder: (context, snapshot) => Column(
      children: [
        if (snapshot.connectionState == ConnectionState.waiting)
          const Padding(
            padding: EdgeInsets.all(8),
            child: Center(child: CircularProgressIndicator()),
          ),
        if (snapshot.hasError)
          Column(
            children: [
              const SizedBox(height: 16),
              Text(
                S
                    .of(context)
                    .text('No se pudieron cargar los reportes relacionados.'),
              ),
              const SizedBox(height: 8),
              TextButton(
                onPressed: () => setState(() {
                  _future = _load();
                }),
                child: Text(S.of(context).text('Reintentar')),
              ),
            ],
          ),
        if (snapshot.connectionState == ConnectionState.done &&
            !snapshot.hasError &&
            (snapshot.data?.isEmpty ?? true))
          Padding(
            padding: EdgeInsets.only(top: 16),
            child: Text(
              S.of(context).text('No hay reportes relacionados disponibles.'),
            ),
          ),
        for (final report in snapshot.data ?? [])
          Column(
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
                onPressed: widget.controller.following
                    ? null
                    : () => widget.controller.follow(report),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(Icons.favorite_border),
                    SizedBox(width: 8),
                    Flexible(child: Text(S.of(context).followReport)),
                  ],
                ),
              ),
            ],
          ),
      ],
    ),
  );
}
