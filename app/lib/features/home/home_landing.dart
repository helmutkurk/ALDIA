import 'package:flutter/material.dart';

import '../../core/categories.dart';
import '../../core/number_format.dart';
import '../../core/strings.dart';
import '../../core/theme.dart';
import '../drafts/draft_record.dart';
import 'bottom_navigation_reselect.dart';
import 'home_map_preview.dart';

class Landing extends StatelessWidget {
  const Landing({
    super.key,
    required this.resolved,
    required this.onExplore,
    required this.onReport,
    this.reloadToken = 0,
  });
  final Future<int?> resolved;
  final VoidCallback onExplore;
  final VoidCallback onReport;
  final int reloadToken;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final text = scheme.onSurface;
    final muted = scheme.onSurfaceVariant;
    return ColoredBox(
      color: scheme.surface,
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 480),
          child: ListView(
            controller: BottomNavigationReselect.landingScrollController,
            shrinkWrap: true,
            padding: EdgeInsets.symmetric(
              horizontal: MediaQuery.sizeOf(context).width < 600
                  ? AldiaSpace.l
                  : AldiaSpace.xl,
              vertical: AldiaSpace.xl,
            ),
            children: [
              Row(
                children: [
                  const SizedBox(width: AldiaSpace.target),
                  Expanded(
                    child: ExcludeSemantics(
                      child: Icon(
                        Icons.location_city_outlined,
                        color: scheme.primary,
                        size: 48,
                      ),
                    ),
                  ),
                  IconButton(
                    tooltip: 'Cómo funciona AlDía',
                    onPressed: () => _showHowItWorks(context),
                    icon: const Icon(
                      Icons.info_outline,
                      semanticLabel: 'Cómo funciona AlDía',
                    ),
                  ),
                ],
              ),
              const SizedBox(height: AldiaSpace.l),
              Semantics(
                header: true,
                child: Text(
                  'Tu ciudad, AlDía',
                  textAlign: TextAlign.center,
                  style: theme.textTheme.headlineMedium?.copyWith(color: text),
                ),
              ),
              const SizedBox(height: AldiaSpace.m),
              Text(
                'Reporte problemas de su calle con una foto verificada.',
                textAlign: TextAlign.center,
                style: theme.textTheme.bodyLarge?.copyWith(color: muted),
              ),
              const SizedBox(height: AldiaSpace.xl),
              // Coral key call to action, as in the Figma design.
              FilledButton.icon(
                style: FilledButton.styleFrom(
                  minimumSize: const Size(AldiaSpace.target, 56),
                  backgroundColor: AldiaColors.accentOf(context),
                  foregroundColor: AldiaColors.onAccent,
                ),
                onPressed: onReport,
                icon: const Icon(Icons.add_a_photo_outlined, size: 24),
                label: const Text('Reportar un problema'),
              ),
              const SizedBox(height: AldiaSpace.s),
              OutlinedButton.icon(
                style:
                    OutlinedButton.styleFrom(
                      minimumSize: const Size(AldiaSpace.target, 56),
                      backgroundColor: Colors.transparent,
                      foregroundColor: scheme.primary,
                      side: BorderSide(color: scheme.primary),
                    ).copyWith(
                      side: WidgetStateProperty.resolveWith((states) {
                        return BorderSide(
                          color: scheme.primary,
                          width: states.contains(WidgetState.focused) ? 2 : 1,
                        );
                      }),
                    ),
                onPressed: onExplore,
                icon: const Icon(Icons.explore_outlined),
                label: const Text('Explorar mi ciudad'),
              ),
              const SizedBox(height: AldiaSpace.l),
              HomeMapPreview(key: ValueKey(reloadToken), onExplore: onExplore),
              const SizedBox(height: AldiaSpace.xxl),
              Divider(color: scheme.outlineVariant, height: 1),
              const SizedBox(height: AldiaSpace.l),
              FutureBuilder<int?>(
                future: resolved,
                builder: (context, snapshot) => Column(
                  children: [
                    Text(
                      snapshot.data?.humanizedCount() ?? '—',
                      textAlign: TextAlign.center,
                      style: theme.textTheme.headlineSmall?.copyWith(
                        color: text,
                        fontWeight: FontWeight.w700,
                        fontFeatures: const [FontFeature.tabularFigures()],
                      ),
                    ),
                    Text(
                      snapshot.hasData
                          ? 'reportes resueltos'
                          : 'Reportes resueltos: dato no disponible',
                      textAlign: TextAlign.center,
                      style: theme.textTheme.bodyMedium?.copyWith(color: muted),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Future<void> _showHowItWorks(
    BuildContext context,
  ) => showModalBottomSheet<void>(
    context: context,
    barrierLabel: S.close,
    isScrollControlled: true,
    sheetAnimationStyle: MediaQuery.disableAnimationsOf(context)
        ? AnimationStyle.noAnimation
        : null,
    builder: (context) => SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(AldiaSpace.xl),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Semantics(
              header: true,
              child: Text(
                'Cómo funciona AlDía',
                style: Theme.of(context).textTheme.titleLarge,
              ),
            ),
            const ListTile(
              contentPadding: EdgeInsets.zero,
              title: Text('Reportar'),
              subtitle: Text(
                'Envíe una foto y la ubicación de un problema para que el municipio lo reciba.',
              ),
            ),
            const ListTile(
              contentPadding: EdgeInsets.zero,
              title: Text('Explorar / mapa'),
              subtitle: Text(
                'Vea los reportes de su zona y el estado de cada uno.',
              ),
            ),
            const ListTile(
              contentPadding: EdgeInsets.zero,
              title: Text('Mis reportes'),
              subtitle: Text(
                'Consulte sus envíos y los avances de los reportes que sigue.',
              ),
            ),
            TextButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Cerrar'),
            ),
          ],
        ),
      ),
    ),
  );
}

/// Draft reminder on Inicio's white hero: a light blue card with the coral
/// accent, so it stands out from the page.
class DraftBanner extends StatelessWidget {
  const DraftBanner({super.key, required this.draft, required this.onTap});
  final DraftRecord draft;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final category = draft.categoryId == null
        ? null
        : categoryById(draft.categoryId!).label;
    final width = MediaQuery.sizeOf(context).width;
    final onCard = scheme.onPrimaryContainer;
    return ColoredBox(
      color: scheme.surface,
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 480),
          child: Padding(
            padding: EdgeInsets.fromLTRB(
              width < 600 ? AldiaSpace.l : AldiaSpace.xl,
              AldiaSpace.s,
              width < 600 ? AldiaSpace.l : AldiaSpace.xl,
              0,
            ),
            child: Material(
              color: scheme.primaryContainer,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(AldiaRadius.card),
              ),
              clipBehavior: Clip.antiAlias,
              child: InkWell(
                // Announced as one button: title, help and age.
                onTap: onTap,
                child: ConstrainedBox(
                  constraints: const BoxConstraints(minHeight: 56),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: AldiaSpace.l,
                      vertical: AldiaSpace.m,
                    ),
                    child: Row(
                      children: [
                        ExcludeSemantics(
                          child: Container(
                            width: 40,
                            height: 40,
                            decoration: BoxDecoration(
                              color: AldiaColors.accentOf(context),
                              shape: BoxShape.circle,
                            ),
                            child: const Icon(
                              Icons.edit_note,
                              color: AldiaColors.onAccent,
                            ),
                          ),
                        ),
                        const SizedBox(width: AldiaSpace.m),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                S.continueDraft,
                                style: theme.textTheme.titleMedium?.copyWith(
                                  color: onCard,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                S.draftBannerHelp,
                                style: theme.textTheme.bodySmall?.copyWith(
                                  color: onCard,
                                ),
                              ),
                              Text(
                                [
                                  ?category,
                                  S.age(draft.createdAt, DateTime.now()),
                                ].join(' · '),
                                style: theme.textTheme.bodySmall?.copyWith(
                                  color: onCard,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: AldiaSpace.s),
                        Icon(Icons.chevron_right, color: onCard),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
