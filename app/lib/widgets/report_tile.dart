import 'dart:async';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../core/categories.dart';
import '../core/citizen_states.dart';
import '../core/strings.dart';
import '../core/text_x.dart';
import '../core/theme.dart';
import 'place_text.dart';
import 'report_photo.dart';
import 'status_chips.dart';
import '../data/report.dart';
import '../data/report_repository.dart';
import '../services/haptics.dart';
import '../services/share_service.dart';

/// Public report card. Actions remain separate semantic targets from the detail.
class ReportTile extends StatelessWidget {
  const ReportTile({
    super.key,
    required this.report,
    required this.onTap,
    this.statusSummary = false,
    this.updated = false,
    this.showActions = true,
  });
  final Report report;
  final VoidCallback onTap;
  final bool statusSummary;
  final bool updated;

  /// Hides the follow and share buttons when the screen offers its own.
  final bool showActions;

  @override
  Widget build(BuildContext context) {
    final category = categoryById(report.category);
    final state = citizenStateFor(report.citizenState, strings: S.of(context));
    final repository = context.read<ReportRepository>();
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    // Follow and share sit beside the status line but stay separate semantic
    // targets, so they are laid over the tappable card instead of inside it.
    return Card(
      clipBehavior: Clip.antiAlias,
      color: scheme.surface,
      child: LayoutBuilder(
        builder: (context, constraints) {
          final photoHeight = constraints.maxWidth * 9 / 16;
          return Stack(
            children: [
              Semantics(
                button: true,
                label:
                    '${category.labelFor(context)}. ${state.label}. ${S.of(context).viewDetail}',
                child: InkWell(
                  onTap: onTap,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      SizedBox(
                        height: photoHeight,
                        child: ExcludeSemantics(
                          child: ReportPhoto(
                            url: repository.thumbnailUrl(report),
                            fit: BoxFit.cover,
                            semanticLabel: S
                                .of(context)
                                .photoLabel(
                                  category.labelFor(context),
                                  state.label,
                                ),
                          ),
                        ),
                      ),
                      Padding(
                        padding: const EdgeInsets.all(AldiaSpace.l),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Padding(
                              // Room for the follow and share buttons.
                              padding: EdgeInsets.only(
                                right: showActions ? 2 * AldiaSpace.target : 0,
                              ),
                              child: ConstrainedBox(
                                constraints: const BoxConstraints(
                                  minHeight: AldiaSpace.target - AldiaSpace.l,
                                ),
                                child: Align(
                                  alignment: Alignment.centerLeft,
                                  child: statusSummary
                                      ? StatusSummaryChip(
                                          state: report.citizenState,
                                        )
                                      : StatusLabel(
                                          state: report.citizenState,
                                          style: theme.textTheme.titleSmall,
                                        ),
                                ),
                              ),
                            ),
                            const SizedBox(height: AldiaSpace.s),
                            if (updated)
                              Text(
                                S.of(context).mineUpdated,
                                style: theme.textTheme.labelSmall?.copyWith(
                                  color: scheme.onSurfaceVariant,
                                ),
                              ),
                            Text(
                              category.labelFor(context),
                              style: theme.textTheme.titleLarge?.copyWith(
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            const SizedBox(height: AldiaSpace.xs),
                            PlaceText(
                              position: report.position,
                              icon: true,
                              style: theme.textTheme.bodyLarge,
                            ),
                            if (report.note.isUsable)
                              Padding(
                                padding: const EdgeInsets.only(
                                  top: AldiaSpace.xs,
                                ),
                                child: Text(
                                  report.note!,
                                  style: theme.textTheme.bodyLarge,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                            const SizedBox(height: AldiaSpace.s),
                            Text(
                              S
                                  .of(context)
                                  .sentAgo(report.createdAt, DateTime.now()),
                              style: theme.textTheme.bodySmall?.copyWith(
                                color: scheme.onSurfaceVariant,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              if (showActions)
                Positioned(
                  top: photoHeight + AldiaSpace.xs,
                  right: AldiaSpace.xs,
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      _FollowButton(report: report),
                      IconButton(
                        tooltip: S.of(context).text('Compartir reporte'),
                        icon: const Icon(Icons.share_outlined),
                        onPressed: () async {
                          try {
                            final shared = await ShareService.shareReport(
                              report.id,
                              strings: S.of(context),
                            );
                            if (!shared && context.mounted) {
                              unawaited(HapticsHelper.success());
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(
                                  content: Text(
                                    S
                                        .of(context)
                                        .text(
                                          'Enlace copiado. Pégalo en WhatsApp o donde quieras compartirlo.',
                                        ),
                                  ),
                                ),
                              );
                            }
                          } catch (_) {
                            if (context.mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(
                                  content: Text(
                                    S
                                        .of(context)
                                        .text(
                                          'No se pudo compartir el reporte. Inténtalo de nuevo.',
                                        ),
                                  ),
                                ),
                              );
                            }
                          }
                        },
                      ),
                    ],
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}

class _FollowButton extends StatelessWidget {
  const _FollowButton({required this.report});
  final Report report;

  @override
  Widget build(BuildContext context) {
    final repository = context.read<ReportRepository>();
    return AnimatedBuilder(
      animation: repository.local,
      builder: (context, _) {
        final followed = repository.local.follows(report.id);
        return IconButton(
          tooltip: followed
              ? S.of(context).text('Dejar de seguir reporte')
              : S.of(context).followReport,
          isSelected: followed,
          selectedIcon: const Icon(Icons.favorite),
          icon: const Icon(Icons.favorite_border),
          onPressed: () async {
            unawaited(HapticsHelper.light());
            try {
              if (followed) {
                await repository.local.setFollow(report.id, false);
              } else {
                await repository.follow(report);
              }
            } catch (_) {
              if (context.mounted) {
                unawaited(HapticsHelper.error());
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text(S.of(context).storageError)),
                );
              }
            }
          },
        );
      },
    );
  }
}
