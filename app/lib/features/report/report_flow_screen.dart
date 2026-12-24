import 'dart:async';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../core/strings.dart';
import '../../data/report_repository.dart';
import '../../services/haptics.dart';
import '../../services/location_service.dart';
import '../../services/photo_service.dart';
import '../drafts/draft_record.dart';
import '../drafts/draft_store.dart';
import '../outbox/outbox_service.dart';
import 'report_category_step.dart';
import 'report_details_steps.dart';
import 'report_duplicates_step.dart';
import '../../widgets/aldia_banner.dart';
import 'report_flow_controller.dart';
import 'report_flow_widgets.dart';
import 'report_location_step.dart';
import 'report_photo_step.dart';
import 'report_result_view.dart';

class ReportFlowScreen extends StatelessWidget {
  const ReportFlowScreen({super.key, this.draft});
  final DraftRecord? draft;

  @override
  Widget build(BuildContext context) => ChangeNotifierProvider(
    create: (context) {
      final controller = ReportFlowController(
        repository: context.read<ReportRepository>(),
        location: context.read<LocationService>(),
        photos: context.read<PhotoService>(),
        drafts: context.read<DraftStore?>(),
        outbox: context.read<OutboxService?>(),
      );
      unawaited(controller.loadCategories());
      if (draft != null) unawaited(controller.restore(draft!));
      return controller;
    },
    child: _FlowView(draft: draft),
  );
}

class _FlowView extends StatefulWidget {
  const _FlowView({this.draft});
  final DraftRecord? draft;
  @override
  State<_FlowView> createState() => _FlowViewState();
}

class _FlowViewState extends State<_FlowView> with WidgetsBindingObserver {
  final _heading = FocusNode();
  ReportFlowController? _controller;
  String? _lastHeading;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _controller ??= context.read<ReportFlowController>()
      ..addListener(_focusHeading);
  }

  void _focusHeading() {
    final c = _controller!;
    if (c.restoring || c.restoreFailed) return;
    final key = '${c.step.name}:${c.submitState.name}';
    if (_lastHeading == key) return;
    _lastHeading = key;
    switch (c.submitState) {
      case SubmitState.done:
        if (c.result?.status == 'rejected') unawaited(HapticsHelper.error());
      case SubmitState.queued ||
          SubmitState.manualSaved ||
          SubmitState.followed:
        unawaited(HapticsHelper.success());
      case SubmitState.failed:
        unawaited(HapticsHelper.error());
      default:
        break;
    }
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _heading.requestFocus();
    });
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      unawaited(_controller?.checkPhotoIntegrity());
    } else {
      unawaited(_controller?.saveDraft());
    }
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _controller?.removeListener(_focusHeading);
    unawaited(_controller?.saveDraft());
    _heading.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = context.watch<ReportFlowController>();
    _focusHeading();
    final outcome = c.submitState;
    final result =
        outcome == SubmitState.done ||
        outcome == SubmitState.queued ||
        outcome == SubmitState.manualSaved ||
        outcome == SubmitState.followed;
    final restoring = c.restoring || c.restoreFailed;
    return Scaffold(
      appBar: AppBar(
        title: Text(S.of(context).newReport),
        actions: [
          IconButton(
            tooltip: S.of(context).text('Ayuda para reportar'),
            icon: const Icon(Icons.help_outline),
            onPressed: () {
              FocusManager.instance.primaryFocus?.unfocus();
              showDialog<void>(
                context: context,
                animationStyle: MediaQuery.disableAnimationsOf(context)
                    ? AnimationStyle.noAnimation
                    : const AnimationStyle(
                        duration: Duration(milliseconds: 180),
                        reverseDuration: Duration(milliseconds: 120),
                      ),
                builder: (context) => AlertDialog(
                  title: Text(S.of(context).text('Tu reporte, paso a paso')),
                  content: Text(
                    S
                        .of(context)
                        .text(
                          'Confirma el lugar y elige una categoría. Luego toma una foto en el momento y revisa los datos antes de enviar.',
                        ),
                  ),
                  actions: [
                    TextButton(
                      onPressed: () => Navigator.pop(context),
                      child: Text(S.of(context).close),
                    ),
                  ],
                ),
              );
            },
          ),
          if (Navigator.of(context).canPop())
            IconButton(
              tooltip: S.of(context).close,
              onPressed: () => Navigator.of(context).maybePop(),
              icon: const Icon(Icons.close),
            ),
        ],
      ),
      bottomNavigationBar: result || outcome == SubmitState.sending || restoring
          ? null
          : Container(
              decoration: BoxDecoration(
                color: Theme.of(context).colorScheme.surface,
                border: Border(
                  top: BorderSide(
                    color: Theme.of(context).colorScheme.outlineVariant,
                  ),
                ),
              ),
              child: SafeArea(
                top: false,
                child: Align(
                  alignment: Alignment.topCenter,
                  heightFactor: 1,
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 680),
                    child: Padding(
                      padding: EdgeInsets.fromLTRB(
                        MediaQuery.sizeOf(context).width < 600 ? 16 : 24,
                        12,
                        MediaQuery.sizeOf(context).width < 600 ? 16 : 24,
                        12,
                      ),
                      child: Builder(
                        builder: (context) {
                          final width = MediaQuery.sizeOf(context).width;
                          final gutter = width < 600 ? 16.0 : 24.0;
                          final contentWidth =
                              (width < 600 ? width : 680.0) - gutter * 2;
                          final stackActions =
                              contentWidth < 400 ||
                              MediaQuery.textScalerOf(context).scale(14) > 20;
                          final forward = FilledButton(
                            onPressed: c.canAdvance
                                ? (c.isLastStep ? c.submit : c.next)
                                : null,
                            child: Text(switch (c.step) {
                              FlowStep.category
                                  when c.duplicateMatches != null =>
                                S.of(context).notMyReport,
                              FlowStep.location =>
                                S.of(context).confirmLocation,
                              FlowStep.photo => S.of(context).usePhoto,
                              FlowStep.review => S.of(context).send,
                              FlowStep.category ||
                              FlowStep.note => S.of(context).next,
                            }),
                          );
                          final back = c.step.index > 0
                              ? TextButton(
                                  onPressed:
                                      c.following ||
                                          c.takingPhoto ||
                                          c.checkingDuplicates
                                      ? null
                                      : c.back,
                                  child: Text(S.of(context).back),
                                )
                              : null;
                          return Column(
                            mainAxisSize: MainAxisSize.min,
                            crossAxisAlignment: CrossAxisAlignment.stretch,
                            children: [
                              if (stackActions) ...[
                                forward,
                                if (back != null) ...[
                                  const SizedBox(height: 8),
                                  back,
                                ],
                              ] else if (back != null)
                                Row(
                                  children: [
                                    back,
                                    const SizedBox(width: 12),
                                    Expanded(child: forward),
                                  ],
                                )
                              else
                                forward,
                            ],
                          );
                        },
                      ),
                    ),
                  ),
                ),
              ),
            ),
      body: SafeArea(
        bottom: false,
        child: Align(
          alignment: Alignment.topCenter,
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 680),
            child: ListView(
              keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
              padding: EdgeInsets.fromLTRB(
                MediaQuery.sizeOf(context).width < 600 ? 16 : 24,
                16,
                MediaQuery.sizeOf(context).width < 600 ? 16 : 24,
                24,
              ),
              children: [
                if (c.restoring) ...[
                  const LinearProgressIndicator(),
                  const SizedBox(height: 16),
                  Text(S.of(context).text('Recuperando borrador…')),
                ] else if (c.restoreFailed) ...[
                  Text(S.of(context).text('No se pudo recuperar el borrador.')),
                  const SizedBox(height: 8),
                  OutlinedButton(
                    onPressed: widget.draft == null
                        ? null
                        : () => c.restore(widget.draft!),
                    child: Text(S.of(context).text('Reintentar')),
                  ),
                ] else ...[
                  if (!result) ...[
                    Text(
                      S
                          .of(context)
                          .stepProgress(
                            c.step.index + 1,
                            FlowStep.values.length,
                          ),
                      style: Theme.of(context).textTheme.labelLarge?.copyWith(
                        color: Theme.of(context).colorScheme.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: 8),
                    // The "Paso x de y" text above already says this.
                    ExcludeSemantics(
                      child: ClipRRect(
                        borderRadius: BorderRadius.circular(4),
                        child: LinearProgressIndicator(
                          minHeight: 4,
                          value: (c.step.index + 1) / FlowStep.values.length,
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),
                  ],
                  Focus(
                    focusNode: _heading,
                    child: Semantics(
                      header: true,
                      child: Text(
                        result
                            ? _resultTitle(context, c)
                            : c.duplicateMatches != null
                            ? S.of(context).stepDuplicates
                            : _title(context, c.step),
                        style: Theme.of(context).textTheme.headlineSmall,
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  if (!result && c.step != FlowStep.review) ...[
                    SummaryRow(controller: c),
                    const SizedBox(height: 24),
                  ],
                  if (c.storageError)
                    FlowNotice(
                      S.of(context).storageError,
                      kind: BannerKind.error,
                    ),
                  if (outcome == SubmitState.sending) ...[
                    const LinearProgressIndicator(),
                    const SizedBox(height: 16),
                    Text(S.of(context).sending),
                  ] else if (result)
                    ResultView(controller: c)
                  else ...[
                    switch (c.step) {
                      FlowStep.category when c.duplicateMatches != null =>
                        DuplicatesStep(controller: c),
                      FlowStep.photo => PhotoStep(controller: c),
                      FlowStep.location => LocationStep(controller: c),
                      FlowStep.category => CategoryStep(controller: c),
                      FlowStep.note => NoteStep(controller: c),
                      FlowStep.review => ReviewStep(controller: c),
                    },
                    if (c.submitState == SubmitState.failed)
                      FlowNotice(
                        c.submitError ?? S.of(context).sendError,
                        kind: BannerKind.error,
                      ),
                  ],
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

String _title(BuildContext context, FlowStep step) => switch (step) {
  FlowStep.photo => S.of(context).stepPhoto,
  FlowStep.location => S.of(context).stepLocation,
  FlowStep.category => S.of(context).stepCategory,
  FlowStep.note => S.of(context).stepNote,
  FlowStep.review => S.of(context).stepReview,
};

String _resultTitle(BuildContext context, ReportFlowController c) =>
    switch (c.submitState) {
      SubmitState.queued => S.of(context).waitingNetwork,
      SubmitState.manualSaved => S.of(context).draft,
      SubmitState.followed => S.of(context).following,
      _ => switch (c.result?.status) {
        'verified' => S.of(context).resultVerified,
        'rejected' when c.rejectedAsDuplicate => S.of(context).resultDuplicate,
        'rejected' => S.of(context).resultRejected,
        _ => S.of(context).resultPending,
      },
    };
