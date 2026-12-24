import 'dart:async';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../core/categories.dart';
import '../../core/app_preferences.dart';
import '../../core/citizen_states.dart';
import '../../core/date_format.dart';
import '../../core/strings.dart';
import '../../core/text_x.dart';
import '../../core/theme.dart';
import '../../data/report.dart';
import '../../data/report_repository.dart';
import '../drafts/draft_store.dart';
import '../home/bottom_navigation_reselect.dart';
import '../outbox/outbox_service.dart';
import '../onboarding/onboarding_screen.dart';
import '../../services/citizen_auth_service.dart';
import '../../services/haptics.dart';
import '../../widgets/version_indicator.dart';
import 'login_sheet.dart';

class NoticesScreen extends StatefulWidget {
  const NoticesScreen({super.key, required this.onOpen});
  final void Function(Report) onOpen;
  @override
  State<NoticesScreen> createState() => _NoticesScreenState();
}

class _NoticesScreenState extends State<NoticesScreen> {
  bool _loading = false;
  bool _failed = false;
  Future<void> _refresh() async {
    setState(() {
      _loading = true;
      _failed = false;
    });
    try {
      await context.read<ReportRepository>().mine();
    } catch (_) {
      if (mounted) setState(() => _failed = true);
    }
    if (mounted) setState(() => _loading = false);
  }

  @override
  Widget build(BuildContext context) {
    final repository = context.read<ReportRepository>();
    final theme = Theme.of(context);
    final gutter = MediaQuery.sizeOf(context).width < 600 ? 16.0 : 24.0;
    return AnimatedBuilder(
      animation: repository.local,
      builder: (context, _) {
        final notices = repository.local.notices;
        return RefreshIndicator(
          onRefresh: _refresh,
          child: Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 680),
              child: ListView(
                controller: BottomNavigationReselect.noticesScrollController,
                physics: const AlwaysScrollableScrollPhysics(),
                padding: EdgeInsets.fromLTRB(gutter, 16, gutter, 24),
                children: [
                  Text(
                    S
                        .of(context)
                        .text(
                          'Aquí aparecen los cambios de estado que AlDía detecta al actualizar tus reportes en este dispositivo. Las notificaciones en tu celular todavía no están disponibles.',
                        ),
                    style: theme.textTheme.bodyMedium?.copyWith(
                      color: theme.colorScheme.onSurfaceVariant,
                    ),
                  ),
                  const SizedBox(height: AldiaSpace.l),
                  OutlinedButton.icon(
                    onPressed: _loading ? null : _refresh,
                    icon: const Icon(Icons.refresh),
                    label: Text(S.of(context).text('Actualizar avisos')),
                  ),
                  if (_loading) ...[
                    const SizedBox(height: AldiaSpace.l),
                    const LinearProgressIndicator(),
                  ],
                  if (_failed)
                    Padding(
                      padding: const EdgeInsets.only(top: AldiaSpace.l),
                      child: Semantics(
                        liveRegion: true,
                        child: Container(
                          padding: const EdgeInsets.all(AldiaSpace.m),
                          decoration: BoxDecoration(
                            color: theme.colorScheme.errorContainer,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            S
                                .of(context)
                                .text(
                                  'No se pudo actualizar. Los avisos guardados siguen disponibles.',
                                ),
                            style: theme.textTheme.bodyMedium?.copyWith(
                              color: theme.colorScheme.onErrorContainer,
                            ),
                          ),
                        ),
                      ),
                    ),
                  if (notices.isEmpty)
                    Padding(
                      padding: const EdgeInsets.symmetric(
                        vertical: AldiaSpace.xxl,
                      ),
                      child: Column(
                        children: [
                          ExcludeSemantics(
                            child: Container(
                              width: 72,
                              height: 72,
                              decoration: BoxDecoration(
                                color: theme.colorScheme.primaryContainer,
                                borderRadius: BorderRadius.circular(16),
                              ),
                              alignment: Alignment.center,
                              child: Icon(
                                Icons.notifications_none,
                                size: 32,
                                color: theme.colorScheme.onPrimaryContainer,
                              ),
                            ),
                          ),
                          SizedBox(height: AldiaSpace.l),
                          Text(
                            S.of(context).text('Todavía no tienes avisos.'),
                            textAlign: TextAlign.center,
                            style: theme.textTheme.titleLarge,
                          ),
                          SizedBox(height: AldiaSpace.s),
                          Text(
                            S
                                .of(context)
                                .text(
                                  'Los cambios de estado de tus reportes aparecerán aquí.',
                                ),
                            textAlign: TextAlign.center,
                            style: theme.textTheme.bodyMedium?.copyWith(
                              color: theme.colorScheme.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    ),
                  for (var i = 0; i < notices.length; i++)
                    Padding(
                      padding: EdgeInsets.only(
                        top: i == 0 ? AldiaSpace.l : AldiaSpace.m,
                      ),
                      child: Card(
                        child: ListTile(
                          contentPadding: const EdgeInsets.all(16),
                          minTileHeight: 64,
                          leading: Icon(
                            citizenStateFor(
                              notices[i].state,
                              strings: S.of(context),
                            ).icon,
                          ),
                          title: Text(
                            categoryById(notices[i].category).labelFor(context),
                            style: theme.textTheme.titleMedium,
                          ),
                          subtitle: Text(
                            '${citizenStateFor(notices[i].state, strings: S.of(context)).label}\n${notices[i].at.formattedDate(S.of(context).languageCode)} · ${S.of(context).reference(notices[i].reportId)}',
                            style: theme.textTheme.bodySmall,
                          ),
                          isThreeLine: false,
                          onTap: () async {
                            try {
                              final report = await repository.get(
                                notices[i].reportId,
                              );
                              if (mounted) widget.onOpen(report);
                            } catch (_) {
                              if (context.mounted) {
                                unawaited(HapticsHelper.error());
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(
                                    content: Text(S.of(context).loadError),
                                  ),
                                );
                              }
                            }
                          },
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key, required this.onCleared, this.onTour});
  final VoidCallback onCleared;

  /// Replays the Inicio coach mark tour. Hidden when null.
  final VoidCallback? onTour;
  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  bool _deleting = false;
  bool _signingOut = false;

  Future<void> _signOut() async {
    setState(() => _signingOut = true);
    String? message;
    try {
      final repository = context.read<ReportRepository>();
      await repository.testAccount?.end();
      if (repository.auth.isSignedIn) await repository.auth.signOut();
    } on CitizenAuthException catch (e) {
      message = e.message;
    } catch (_) {
      message = 'No se pudo cerrar la sesión. Inténtalo de nuevo.';
    }
    if (!mounted) return;
    setState(() => _signingOut = false);
    widget.onCleared();
    if (message != null) {
      unawaited(HapticsHelper.error());
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text(S.of(context).text(message))));
    }
  }

  Future<void> _clear() async {
    FocusManager.instance.primaryFocus?.unfocus();
    final confirmed = await showDialog<bool>(
      context: context,
      animationStyle: MediaQuery.disableAnimationsOf(context)
          ? AnimationStyle.noAnimation
          : const AnimationStyle(
              duration: Duration(milliseconds: 180),
              reverseDuration: Duration(milliseconds: 120),
            ),
      builder: (context) => AlertDialog(
        title: Text(
          S.of(context).text('¿Borrar mis datos de este dispositivo?'),
        ),
        content: Text(
          S
              .of(context)
              .text(
                'Se borrarán borradores y sus fotos, reportes por enviar, seguimientos, avisos y la lista de tus reportes. Los reportes ya enviados seguirán siendo públicos en el servidor.',
              ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: Text(S.of(context).cancel),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            style:
                FilledButton.styleFrom(
                  backgroundColor: Theme.of(context).colorScheme.error,
                  foregroundColor: Theme.of(context).colorScheme.onError,
                ).copyWith(
                  side: WidgetStateProperty.resolveWith((states) {
                    if (states.contains(WidgetState.disabled)) return null;
                    if (!states.contains(WidgetState.focused)) {
                      return const BorderSide(color: Colors.transparent);
                    }
                    return BorderSide(
                      color: Theme.of(context).colorScheme.onError,
                      width: 2,
                    );
                  }),
                ),
            child: Text(S.of(context).text('Borrar datos locales')),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    final repository = context.read<ReportRepository>();
    final drafts = context.read<DraftStore?>();
    final outbox = context.read<OutboxService?>();
    setState(() => _deleting = true);
    try {
      // Outbox operations serialize with an in-flight send before forgetting ids.
      for (final entry in outbox?.entries ?? const <OutboxEntry>[]) {
        await outbox!.remove(entry.draft.id);
      }
      for (final draft in await drafts?.loadAll() ?? []) {
        await drafts!.delete(draft.id);
      }
      await repository.clearLocalData();
      try {
        await repository.testAccount?.end();
        await repository.auth.signOut();
      } catch (_) {}
      if (!mounted) return;
      widget.onCleared();
      unawaited(HapticsHelper.heavy());
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(S.of(context).text('Datos locales borrados.'))),
      );
    } catch (_) {
      if (mounted) {
        unawaited(HapticsHelper.error());
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              S
                  .of(context)
                  .text(
                    'No se pudieron borrar todos los datos. Inténtalo de nuevo.',
                  ),
            ),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _deleting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final repository = context.read<ReportRepository>();
    final preferences = context.watch<AppPreferences?>();
    final local = repository.local;
    final auth = repository.auth;
    final theme = Theme.of(context);
    final gutter = MediaQuery.sizeOf(context).width < 600 ? 16.0 : 24.0;
    return Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 680),
        child: AnimatedBuilder(
          animation: Listenable.merge([local, auth, repository.testAccount]),
          builder: (context, _) => ListView(
            controller: BottomNavigationReselect.profileScrollController,
            padding: EdgeInsets.fromLTRB(gutter, 16, gutter, 24),
            children: [
              Center(
                child: ExcludeSemantics(
                  child: Container(
                    width: 72,
                    height: 72,
                    decoration: BoxDecoration(
                      color: theme.colorScheme.primaryContainer,
                      borderRadius: BorderRadius.circular(16),
                    ),
                    alignment: Alignment.center,
                    child: Icon(
                      Icons.person_outline,
                      size: 32,
                      color: theme.colorScheme.onPrimaryContainer,
                    ),
                  ),
                ),
              ),
              const SizedBox(height: AldiaSpace.xl),
              Semantics(
                header: true,
                child: Text(
                  S.of(context).text('Tu perfil en AlDía'),
                  style: Theme.of(context).textTheme.headlineSmall,
                ),
              ),
              const SizedBox(height: AldiaSpace.xl),
              Text(
                S.of(context).text('Tu cuenta'),
                style: theme.textTheme.titleMedium,
              ),
              const SizedBox(height: AldiaSpace.s),
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: const Icon(Icons.phone_outlined),
                title: Text(S.of(context).text('Número de celular')),
                subtitle: Text(
                  (repository.testAccount?.active ?? false)
                      ? S.of(context).text('Cuenta de prueba')
                      : auth.maskedPhone.isUsable
                      ? auth.maskedPhone!
                      : S
                            .of(context)
                            .text(
                              'Sin verificar. Verifica tu número para consultar tus reportes desde tu cuenta.',
                            ),
                ),
              ),
              if (repository.hasAccount)
                OutlinedButton.icon(
                  onPressed: _signingOut ? null : _signOut,
                  icon: const Icon(Icons.logout),
                  label: Text(S.of(context).text('Cerrar sesión')),
                )
              else
                FilledButton(
                  onPressed: () async {
                    final verified = await showCitizenLogin(context, auth);
                    if (mounted && verified) {
                      setState(() {});
                      widget.onCleared();
                    }
                  },
                  child: Text(S.of(context).text('Verificar mi número')),
                ),
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: Icon(Icons.visibility_outlined),
                title: Text(S.of(context).text('Nombre público')),
                subtitle: Text(
                  S
                      .of(context)
                      .text(
                        'Al verificar tu número puedes elegir un nombre y autorizar su publicación en reportes nuevos. Tu número siempre es privado.',
                      ),
                ),
              ),
              const SizedBox(height: AldiaSpace.xl),
              Text(
                S.of(context).text('Acerca de AlDía'),
                style: theme.textTheme.titleMedium,
              ),
              const SizedBox(height: AldiaSpace.s),
              OutlinedButton.icon(
                onPressed: () => showOnboardingGuide(context),
                icon: const Icon(Icons.help_outline),
                label: Text(S.of(context).onboardingReplay),
              ),
              if (widget.onTour case final onTour?) ...[
                const SizedBox(height: AldiaSpace.s),
                OutlinedButton.icon(
                  onPressed: onTour,
                  icon: const Icon(Icons.tour_outlined),
                  label: Text(S.of(context).text(S.coachReplay)),
                ),
              ],
              if (preferences != null)
                _DisplayPreferences(preferences: preferences),
              ListTile(
                contentPadding: EdgeInsets.zero,
                leading: Icon(Icons.info_outline),
                title: Text(S.of(context).text('Versión de AlDía')),
                subtitle: VersionIndicator(),
              ),
              const SizedBox(height: AldiaSpace.xl),
              const Divider(),
              const SizedBox(height: AldiaSpace.xl),
              OutlinedButton.icon(
                onPressed: _deleting ? null : _clear,
                icon: const Icon(Icons.delete_outline),
                label: Text(S.of(context).text('Borrar mis datos')),
                style:
                    OutlinedButton.styleFrom(
                      foregroundColor: theme.colorScheme.error,
                    ).copyWith(
                      side: WidgetStateProperty.resolveWith((states) {
                        if (states.contains(WidgetState.disabled)) return null;
                        return BorderSide(
                          color: theme.colorScheme.error,
                          width: states.contains(WidgetState.focused) ? 2 : 1,
                        );
                      }),
                    ),
              ),
              if (_deleting) const LinearProgressIndicator(),
            ],
          ),
        ),
      ),
    );
  }
}

class _DisplayPreferences extends StatefulWidget {
  const _DisplayPreferences({required this.preferences});
  final AppPreferences preferences;

  @override
  State<_DisplayPreferences> createState() => _DisplayPreferencesState();
}

class _DisplayPreferencesState extends State<_DisplayPreferences> {
  bool _saving = false;

  Future<void> _save(Future<void> Function() save) async {
    setState(() => _saving = true);
    try {
      await save();
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              S
                  .of(context)
                  .text(
                    'No se pudo guardar la preferencia. Inténtalo de nuevo.',
                  ),
            ),
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final preferences = widget.preferences;
    final strings = S.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const SizedBox(height: AldiaSpace.l),
        InputDecorator(
          decoration: InputDecoration(labelText: strings.text('Apariencia')),
          child: DropdownButtonHideUnderline(
            child: DropdownButton<ThemeMode>(
              key: const ValueKey('appearance-choice'),
              value: preferences.themeMode,
              isExpanded: true,
              items: [
                for (final (mode, label) in [
                  (ThemeMode.system, 'Sistema'),
                  (ThemeMode.light, 'Claro'),
                  (ThemeMode.dark, 'Oscuro'),
                ])
                  DropdownMenuItem(
                    value: mode,
                    child: Text(strings.text(label)),
                  ),
              ],
              onChanged: _saving
                  ? null
                  : (value) {
                      if (value != null) {
                        unawaited(_save(() => preferences.setThemeMode(value)));
                      }
                    },
            ),
          ),
        ),
        const SizedBox(height: AldiaSpace.xl),
        InputDecorator(
          decoration: InputDecoration(labelText: strings.text('Idioma')),
          child: DropdownButtonHideUnderline(
            child: DropdownButton<String>(
              key: const ValueKey('language-choice'),
              value: preferences.language,
              isExpanded: true,
              items: [
                DropdownMenuItem(
                  value: 'system',
                  child: Text(strings.text('Sistema')),
                ),
                const DropdownMenuItem(value: 'es', child: Text('Español')),
                const DropdownMenuItem(value: 'en', child: Text('English')),
              ],
              onChanged: _saving
                  ? null
                  : (value) {
                      if (value != null) {
                        unawaited(_save(() => preferences.setLanguage(value)));
                      }
                    },
            ),
          ),
        ),
        const SizedBox(height: AldiaSpace.l),
      ],
    );
  }
}
