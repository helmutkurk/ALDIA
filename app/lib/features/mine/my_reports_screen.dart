import 'dart:async';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../core/categories.dart';
import '../../core/strings.dart';
import '../../data/report.dart';
import '../../data/report_repository.dart';
import '../../core/theme.dart';
import '../../services/haptics.dart';
import '../../widgets/empty_state.dart';
import '../../widgets/report_tile.dart';
import '../../widgets/routes.dart';
import '../detail/report_detail_screen.dart';
import '../drafts/draft_record.dart';
import '../drafts/draft_store.dart';
import '../home/bottom_navigation_reselect.dart';
import '../home/report_map_view.dart';
import '../outbox/outbox_service.dart';
import '../report/report_flow_screen.dart';

/// Unsent work first (outbox, then drafts), then the reports already sent.
class MyReportsScreen extends StatefulWidget {
  const MyReportsScreen({
    super.key,
    this.embedded = false,
    this.reloadToken = 0,
    this.active = true,
  });

  /// True inside the home shell: no app bar of its own.
  final bool embedded;

  /// False while this retained tab is offstage.
  final bool active;

  /// Changing this value reloads the sent reports and the drafts.
  final int reloadToken;

  @override
  State<MyReportsScreen> createState() => _MyReportsScreenState();
}

class _MyReportsScreenState extends State<MyReportsScreen> {
  late Future<List<Report>> _sent;
  List<DraftRecord> _drafts = const [];
  bool _favorites = false;
  // Keep the visit's highlights after clearing the navigation badge. Opening
  // a detail or leaving the tab acknowledges the corresponding visual marker.
  final _updatedIds = <String>{};
  // Reports whose state changed are listed first for the whole visit, even
  // after opening one clears its «Actualizado» marker, so the list does not
  // reshuffle under the person's finger. Cleared when leaving the tab.
  final _changedFirstIds = <String>{};
  bool _draftsLoading = true;
  bool _draftsFailed = false;
  int _draftLoadGeneration = 0;
  int _sentLoadGeneration = 0;

  /// Ids with a delete in progress; their buttons are disabled meanwhile.
  final Set<String> _pendingOperations = {};
  bool _queueRetrying = false;

  OutboxService? _outbox;
  int _queuedCount = 0;

  @override
  void initState() {
    super.initState();
    _sent = _loadSent();
    unawaited(_loadDrafts());
    _outbox = context.read<OutboxService?>();
    _queuedCount = _outbox?.entries.length ?? 0;
    _outbox?.addListener(_onOutboxChanged);
  }

  @override
  void dispose() {
    _outbox?.removeListener(_onOutboxChanged);
    super.dispose();
  }

  /// A shorter queue means reports left it, usually because they were sent:
  /// fetch the sent list again so they show up there.
  void _onOutboxChanged() {
    final count = _outbox?.entries.length ?? 0;
    final shrank = count < _queuedCount;
    _queuedCount = count;
    if (shrank && mounted) _reloadSent();
  }

  @override
  void didUpdateWidget(MyReportsScreen old) {
    super.didUpdateWidget(old);
    if (!widget.active) {
      _updatedIds.clear();
      _changedFirstIds.clear();
    }
    if ((!old.active && widget.active) ||
        old.reloadToken != widget.reloadToken) {
      _reloadSent();
      unawaited(_loadDrafts());
    }
  }

  Future<List<Report>> _loadSent() async {
    final generation = ++_sentLoadGeneration;
    final repository = context.read<ReportRepository>();
    // Let the retained shell finish building before notifying its badge.
    await Future<void>.value();
    if (mounted && widget.active && generation == _sentLoadGeneration) {
      _updatedIds.addAll(repository.local.changedOwnIds);
      _changedFirstIds.addAll(repository.local.changedOwnIds);
      try {
        await repository.local.markMineOpened();
      } catch (_) {
        // The last known collection remains usable offline.
      }
    }
    final reports = await repository.mine();
    if (mounted && widget.active && generation == _sentLoadGeneration) {
      _updatedIds.addAll(repository.local.changedOwnIds);
      _changedFirstIds.addAll(repository.local.changedOwnIds);
      try {
        await repository.local.markMineSeen(reports);
      } catch (_) {
        // Keep the loaded reports usable if local persistence fails.
      }
    }
    return reports;
  }

  Future<void> _setMap(bool map) async {
    unawaited(HapticsHelper.selection());
    try {
      await context.read<ReportRepository>().local.setMineMapView(map);
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(S.of(context).storageError)));
      }
    }
  }

  Future<void> _openReport(Report report) async {
    setState(() => _updatedIds.remove(report.id));
    await AldiaRoute.open<void>(context, ReportDetailScreen(report: report));
    if (mounted && widget.active) _reloadSent();
  }

  Future<void> _loadDrafts() async {
    final generation = ++_draftLoadGeneration;
    final store = context.read<DraftStore?>();
    setState(() {
      _draftsLoading = true;
      _draftsFailed = false;
    });
    try {
      final drafts = await store?.loadAll() ?? const <DraftRecord>[];
      if (!mounted || generation != _draftLoadGeneration) return;
      setState(() {
        _drafts = drafts;
        _draftsLoading = false;
      });
    } catch (_) {
      if (!mounted || generation != _draftLoadGeneration) return;
      setState(() {
        _draftsFailed = true;
        _draftsLoading = false;
      });
    }
  }

  void _reloadSent() {
    setState(() {
      _sent = _loadSent();
    });
  }

  Future<void> _openFlow([DraftRecord? draft]) async {
    await AldiaRoute.open<void>(context, ReportFlowScreen(draft: draft));
    if (!mounted) return;
    _reloadSent();
    unawaited(_loadDrafts());
  }

  Future<bool> _confirmDelete(String question) async {
    FocusManager.instance.primaryFocus?.unfocus();
    final scheme = Theme.of(context).colorScheme;
    return await showDialog<bool>(
          context: context,
          animationStyle: MediaQuery.disableAnimationsOf(context)
              ? AnimationStyle.noAnimation
              : const AnimationStyle(
                  duration: Duration(milliseconds: 180),
                  reverseDuration: Duration(milliseconds: 120),
                ),
          builder: (context) => AlertDialog(
            content: Text(question),
            actions: [
              TextButton(
                onPressed: () => Navigator.of(context).pop(false),
                child: Text(S.of(context).cancel),
              ),
              FilledButton(
                style: FilledButton.styleFrom(
                  minimumSize: const Size(AldiaSpace.target, AldiaSpace.target),
                  backgroundColor: scheme.error,
                  foregroundColor: scheme.onError,
                ),
                onPressed: () => Navigator.of(context).pop(true),
                child: Text(S.of(context).delete),
              ),
            ],
          ),
        ) ??
        false;
  }

  Future<void> _deleteDraft(DraftRecord draft) async {
    if (_pendingOperations.contains(draft.id)) return;
    final store = context.read<DraftStore?>();
    final messenger = ScaffoldMessenger.of(context);
    setState(() => _pendingOperations.add(draft.id));
    try {
      final confirmed = await _confirmDelete(S.of(context).deleteDraftQuestion);
      if (!mounted || !confirmed) return;
      await store?.delete(draft.id);
      if (!mounted) return;
      setState(
        () => _drafts = _drafts.where((item) => item.id != draft.id).toList(),
      );
      await _loadDrafts();
    } catch (_) {
      if (mounted) {
        messenger.showSnackBar(
          SnackBar(content: Text(S.of(context).storageError)),
        );
      }
    } finally {
      if (mounted) setState(() => _pendingOperations.remove(draft.id));
    }
  }

  Future<void> _deleteQueued(OutboxService outbox, OutboxEntry entry) async {
    final id = entry.draft.id;
    if (_pendingOperations.contains(id)) return;
    final messenger = ScaffoldMessenger.of(context);
    setState(() => _pendingOperations.add(id));
    try {
      final confirmed = await _confirmDelete(
        S.of(context).deleteOutboxQuestion,
      );
      if (!mounted || !confirmed) return;
      await outbox.remove(id);
    } catch (_) {
      if (mounted) {
        messenger.showSnackBar(
          SnackBar(content: Text(S.of(context).storageError)),
        );
      }
    } finally {
      if (mounted) setState(() => _pendingOperations.remove(id));
    }
  }

  Future<void> _retryQueue(OutboxService outbox) async {
    if (_queueRetrying) return;
    final messenger = ScaffoldMessenger.of(context);
    setState(() => _queueRetrying = true);
    try {
      await outbox.retry(force: true);
    } catch (_) {
      if (mounted) {
        messenger.showSnackBar(
          SnackBar(content: Text(S.of(context).storageError)),
        );
      }
    } finally {
      if (mounted) setState(() => _queueRetrying = false);
    }
  }

  Future<void> _editQueued(OutboxService outbox, OutboxEntry entry) async {
    final store = context.read<DraftStore?>();
    if (store == null || _pendingOperations.contains(entry.draft.id)) return;
    final id = entry.draft.id;
    setState(() => _pendingOperations.add(id));
    try {
      final photo = await store.readPhoto(entry.draft);
      final path = photo == null ? null : await store.storePhoto(id, photo);
      final draft = entry.draft.copyWith(
        photoPath: path,
        clearPhoto: photo == null,
        clearRetry: true,
      );
      await store.save(draft);
      await outbox.remove(id);
      if (!mounted) return;
      await _openFlow(draft);
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(S.of(context).storageError)));
      }
    } finally {
      if (mounted) {
        setState(() => _pendingOperations.remove(id));
        unawaited(_loadDrafts());
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final outbox = context.read<OutboxService?>();
    final local = context.read<ReportRepository>().local;
    return Scaffold(
      appBar: widget.embedded
          ? null
          : AppBar(title: Text(S.of(context).myReports)),
      body: ListenableBuilder(
        listenable: Listenable.merge([?outbox, local]),
        builder: (context, _) {
          final queued = _favorites
              ? const <OutboxEntry>[]
              : outbox?.entries ?? const <OutboxEntry>[];
          final queuedIds = queued.map((entry) => entry.draft.id).toSet();
          final drafts = _favorites
              ? const <DraftRecord>[]
              : _drafts
                    .where((draft) => !queuedIds.contains(draft.id))
                    .toList();
          return FutureBuilder<List<Report>>(
            future: _sent,
            builder: (context, snapshot) {
              final loading = snapshot.connectionState != ConnectionState.done;
              final sent = (snapshot.data ?? const <Report>[])
                  .where(
                    (report) => _favorites
                        ? local.follows(report.id)
                        : local.owns(report.id),
                  )
                  .toList();
              return ListView(
                controller: widget.embedded
                    ? BottomNavigationReselect.mineScrollController
                    : null,
                padding: const EdgeInsets.fromLTRB(
                  AldiaSpace.l,
                  0,
                  AldiaSpace.l,
                  AldiaSpace.fabClearance,
                ),
                children: [
                  if (queued.isNotEmpty || drafts.isNotEmpty)
                    _SectionHeader(
                      S.of(context).unsent,
                      count: queued.length + drafts.length,
                    ),
                  for (final entry in queued)
                    _LocalCard(
                      kind: _LocalKind.queued,
                      categoryId: entry.draft.categoryId,
                      status: entry.draft.deliveryError == null
                          ? S.of(context).waitingNetwork
                          : S.of(context).text('No se pudo enviar el reporte.'),
                      statusIcon: entry.draft.deliveryError == null
                          ? Icons.wifi_off
                          : Icons.error_outline,
                      help:
                          entry.draft.deliveryError ??
                          (entry.missingPhoto
                              ? S.of(context).missingPhoto
                              : S.of(context).outboxWillRetry),
                      actions: [
                        if (entry.draft.deliveryError != null)
                          _CardAction(
                            label: S.of(context).edit,
                            onPressed:
                                _pendingOperations.contains(entry.draft.id)
                                ? null
                                : () => _editQueued(outbox!, entry),
                          )
                        else if (!entry.missingPhoto)
                          _CardAction(
                            label: S.of(context).retryNow,
                            onPressed: _queueRetrying
                                ? null
                                : () => _retryQueue(outbox!),
                          ),
                        _CardAction(
                          label: S.of(context).delete,
                          destructive: true,
                          onPressed: _pendingOperations.contains(entry.draft.id)
                              ? null
                              : () => _deleteQueued(outbox!, entry),
                        ),
                      ],
                    ),
                  for (final draft in drafts)
                    _LocalCard(
                      kind: _LocalKind.draft,
                      categoryId: draft.categoryId,
                      status: draft.photoPath == null
                          ? S.of(context).draftMissingPhoto
                          : S.of(context).draft,
                      statusIcon: Icons.photo_camera_outlined,
                      help: S.of(context).age(draft.createdAt, DateTime.now()),
                      actions: [
                        _CardAction(
                          label: S.of(context).continueShort,
                          onPressed: () => _openFlow(draft),
                        ),
                        _CardAction(
                          label: S.of(context).delete,
                          destructive: true,
                          onPressed: _pendingOperations.contains(draft.id)
                              ? null
                              : () => _deleteDraft(draft),
                        ),
                      ],
                    ),
                  if (outbox?.persistenceError != null)
                    _RetryNotice(
                      text: S.of(context).storageError,
                      onRetry: _queueRetrying
                          ? null
                          : () => _retryQueue(outbox!),
                    ),
                  if (_draftsLoading && drafts.isEmpty)
                    const Padding(
                      padding: EdgeInsets.all(AldiaSpace.l),
                      child: Center(child: CircularProgressIndicator()),
                    ),
                  if (_draftsFailed)
                    _RetryNotice(
                      text: S.of(context).draftsLoadError,
                      onRetry: () => unawaited(_loadDrafts()),
                    ),
                  _SectionHeader(S.of(context).sentReports),
                  Wrap(
                    spacing: AldiaSpace.m,
                    runSpacing: AldiaSpace.s,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      SegmentedButton<bool>(
                        style: SegmentedButton.styleFrom(
                          minimumSize: const Size(48, 48),
                        ),
                        segments: [
                          ButtonSegment(
                            value: false,
                            label: Text(S.of(context).navList),
                            icon: Icon(Icons.list),
                          ),
                          ButtonSegment(
                            value: true,
                            label: Text(S.of(context).navMap),
                            icon: Icon(Icons.map_outlined),
                          ),
                        ],
                        selected: {local.mineMapView},
                        onSelectionChanged: (value) =>
                            unawaited(_setMap(value.single)),
                      ),
                      FilterChip(
                        label: Text(S.of(context).mineFavorites),
                        avatar: const Icon(Icons.favorite_border),
                        selected: _favorites,
                        materialTapTargetSize: MaterialTapTargetSize.padded,
                        onSelected: (value) {
                          unawaited(HapticsHelper.selection());
                          setState(() => _favorites = value);
                        },
                      ),
                    ],
                  ),
                  const SizedBox(height: AldiaSpace.m),
                  if (loading)
                    const Padding(
                      padding: EdgeInsets.all(24),
                      child: Center(child: CircularProgressIndicator()),
                    ),
                  if (snapshot.hasError)
                    Center(
                      child: Column(
                        children: [
                          Text(S.of(context).loadError),
                          TextButton(
                            onPressed: _reloadSent,
                            child: Text(S.of(context).retry),
                          ),
                        ],
                      ),
                    ),
                  if (!loading &&
                      !snapshot.hasError &&
                      sent.isEmpty &&
                      (_favorites ||
                          (!_draftsLoading &&
                              !_draftsFailed &&
                              outbox?.persistenceError == null)))
                    _favorites
                        ? EmptyState(
                            icon: Icons.favorite_border,
                            title: S.of(context).mineNoFavorites,
                            help: S.of(context).mineNoFavoritesHelp,
                          )
                        : local.mineMapView
                        ? EmptyState(
                            icon: Icons.map_outlined,
                            title: S.of(context).mineNoMapReports,
                            actionLabel: S.of(context).firstReport,
                            onAction: _openFlow,
                          )
                        : _EmptyState(onStart: _openFlow),
                  if (sent.isNotEmpty && local.mineMapView)
                    SizedBox(
                      height: 420,
                      child: ReportPinsMap(
                        key: ValueKey(sent.map((r) => r.id).join(',')),
                        reports: sent,
                        updatedIds: _updatedIds,
                        onOpen: _openReport,
                      ),
                    )
                  else
                    for (final report in changedFirst(sent, _changedFirstIds))
                      Padding(
                        padding: const EdgeInsets.only(bottom: AldiaSpace.s),
                        child: ReportTile(
                          report: report,
                          statusSummary: true,
                          updated: _updatedIds.contains(report.id),
                          onTap: () => _openReport(report),
                        ),
                      ),
                ],
              );
            },
          );
        },
      ),
    );
  }
}

class _SectionHeader extends StatelessWidget {
  const _SectionHeader(this.title, {this.count});
  final String title;
  final int? count;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final style = theme.textTheme.labelLarge?.copyWith(
      color: theme.colorScheme.onSurfaceVariant,
      fontWeight: FontWeight.w700,
      letterSpacing: 1,
    );
    return Semantics(
      header: true,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(0, AldiaSpace.xl, 0, AldiaSpace.m),
        child: Text.rich(
          TextSpan(
            text: title.toUpperCase(),
            children: [
              if (count != null)
                TextSpan(
                  text: '  ($count)',
                  style: style?.copyWith(
                    fontWeight: FontWeight.w500,
                    letterSpacing: 0,
                  ),
                ),
            ],
          ),
          style: style,
        ),
      ),
    );
  }
}

class _CardAction {
  const _CardAction({
    required this.label,
    required this.onPressed,
    this.destructive = false,
  });
  final String label;
  final VoidCallback? onPressed;
  final bool destructive;
}

enum _LocalKind { queued, draft }

/// A queued report (light blue card) or a draft (dashed outline): icon tile,
/// status as icon plus text, title, help and text actions.
class _LocalCard extends StatelessWidget {
  const _LocalCard({
    required this.kind,
    required this.categoryId,
    required this.status,
    required this.statusIcon,
    required this.help,
    required this.actions,
  });

  final _LocalKind kind;
  final String? categoryId;
  final String status;
  final IconData statusIcon;
  final String help;
  final List<_CardAction> actions;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final queued = kind == _LocalKind.queued;
    final category = categoryId == null ? null : categoryById(categoryId!);
    final statusColor = dark
        ? scheme.onSurface
        : queued
        ? AldiaColors.primaryDark
        : AldiaColors.draftText;
    final content = Padding(
      padding: const EdgeInsets.fromLTRB(
        AldiaSpace.l,
        AldiaSpace.l,
        AldiaSpace.l,
        AldiaSpace.xs,
      ),
      child: Semantics(
        container: true,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                ExcludeSemantics(
                  child: Container(
                    width: 56,
                    height: 56,
                    decoration: BoxDecoration(
                      color: queued
                          ? scheme.primaryContainer
                          : dark
                          ? scheme.surfaceContainer
                          : AldiaColors.neutralTile,
                      borderRadius: BorderRadius.circular(AldiaRadius.input),
                    ),
                    child: Icon(
                      queued ? Icons.refresh : Icons.edit_outlined,
                      size: 30,
                      color: queued
                          ? dark
                                ? scheme.onPrimaryContainer
                                : AldiaColors.primaryDark
                          : scheme.onSurfaceVariant,
                    ),
                  ),
                ),
                const SizedBox(width: AldiaSpace.l),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Icon(statusIcon, size: 18, color: statusColor),
                          const SizedBox(width: 6),
                          Expanded(
                            child: Text(
                              status,
                              style: theme.textTheme.labelLarge?.copyWith(
                                color: statusColor,
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 2),
                      Text(
                        category?.labelFor(context) ?? S.of(context).draft,
                        style: theme.textTheme.titleMedium?.copyWith(
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        help,
                        style: theme.textTheme.bodyMedium?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            Wrap(
              spacing: AldiaSpace.s,
              children: [
                for (final action in actions)
                  TextButton(
                    style: TextButton.styleFrom(
                      foregroundColor: action.destructive
                          ? scheme.error
                          : dark
                          ? scheme.primary
                          : AldiaColors.primaryDark,
                      padding: const EdgeInsets.symmetric(
                        horizontal: AldiaSpace.s,
                      ),
                      textStyle: theme.textTheme.titleMedium?.copyWith(
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                    onPressed: action.onPressed,
                    child: Text(action.label),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
    return Padding(
      padding: const EdgeInsets.only(bottom: AldiaSpace.m),
      child: queued
          ? DecoratedBox(
              decoration: BoxDecoration(
                color: scheme.surfaceContainerLow,
                borderRadius: BorderRadius.circular(AldiaRadius.card),
              ),
              child: content,
            )
          : CustomPaint(
              foregroundPainter: _DashedBorderPainter(
                color: dark ? scheme.outline : AldiaColors.dashed,
                radius: AldiaRadius.card,
              ),
              child: content,
            ),
    );
  }
}

/// Dashed rounded outline: marks a draft as unfinished.
class _DashedBorderPainter extends CustomPainter {
  const _DashedBorderPainter({required this.color, required this.radius});
  final Color color;
  final double radius;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.5;
    final path = Path()
      ..addRRect(
        RRect.fromRectAndRadius(
          (Offset.zero & size).deflate(0.75),
          Radius.circular(radius),
        ),
      );
    const dash = 5.0;
    const gap = 4.0;
    for (final metric in path.computeMetrics()) {
      for (var d = 0.0; d < metric.length; d += dash + gap) {
        canvas.drawPath(metric.extractPath(d, d + dash), paint);
      }
    }
  }

  @override
  bool shouldRepaint(_DashedBorderPainter old) =>
      old.color != color || old.radius != radius;
}

/// A failure the person can retry; announced to screen readers.
class _RetryNotice extends StatelessWidget {
  const _RetryNotice({required this.text, required this.onRetry});
  final String text;
  final VoidCallback? onRetry;

  @override
  Widget build(BuildContext context) => Semantics(
    liveRegion: true,
    child: Padding(
      padding: const EdgeInsets.only(bottom: AldiaSpace.m),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(text),
          TextButton(onPressed: onRetry, child: Text(S.of(context).retry)),
        ],
      ),
    ),
  );
}

class _EmptyState extends StatelessWidget {
  const _EmptyState({required this.onStart});
  final VoidCallback onStart;

  @override
  Widget build(BuildContext context) => EmptyState(
    icon: Icons.add_a_photo_outlined,
    title: S.of(context).emptyMine,
    actionLabel: S.of(context).firstReport,
    onAction: onStart,
  );
}

/// [reports] with those in [changedIds] first; both groups keep their order.
@visibleForTesting
List<Report> changedFirst(List<Report> reports, Set<String> changedIds) => [
  ...reports.where((report) => changedIds.contains(report.id)),
  ...reports.where((report) => !changedIds.contains(report.id)),
];
