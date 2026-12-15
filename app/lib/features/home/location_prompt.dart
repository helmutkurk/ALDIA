import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../core/app_preferences.dart';
import '../../core/strings.dart';
import '../../core/theme.dart';
import '../../services/location_service.dart';

/// On open, explains why AlDía uses the location and asks once whether to
/// continue to the system permission (CC-TASK-119). Shown only while the app
/// may still ask; any answer is remembered, and later requests stay in
/// Explorar and the report flow. Returns true when a location was found.
Future<bool> showLocationPromptIfNeeded(BuildContext context) async {
  final preferences = context.read<AppPreferences?>();
  final location = context.read<LocationService>();
  if (preferences == null || preferences.locationPromptDone) return false;
  if (location is! LocationPermissionCheck) return false;
  final check = location as LocationPermissionCheck;
  if (!await check.canAskPermission()) {
    await preferences.markLocationPromptDone();
    return false;
  }
  if (!context.mounted) return false;
  final proceed = await showModalBottomSheet<bool>(
    context: context,
    barrierLabel: S.of(context).close,
    // Sized to its content, so both buttons stay visible on small phones.
    isScrollControlled: true,
    showDragHandle: true,
    sheetAnimationStyle: MediaQuery.disableAnimationsOf(context)
        ? AnimationStyle.noAnimation
        : null,
    builder: (context) => const _LocationPromptSheet(),
  );
  await preferences.markLocationPromptDone();
  if (proceed != true) return false;
  final position = location is LocationDiagnostics
      ? (await (location as LocationDiagnostics).locate()).position
      : await location.currentPosition();
  return position != null;
}

class _LocationPromptSheet extends StatelessWidget {
  const _LocationPromptSheet();

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final s = S.of(context);
    return SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(
          AldiaSpace.l,
          0,
          AldiaSpace.l,
          AldiaSpace.l,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            ExcludeSemantics(
              child: Icon(
                Icons.location_on_outlined,
                size: 40,
                color: theme.colorScheme.primary,
              ),
            ),
            const SizedBox(height: AldiaSpace.m),
            Semantics(
              header: true,
              child: Text(
                s.text('Usa tu ubicación'),
                textAlign: TextAlign.center,
                style: theme.textTheme.titleLarge,
              ),
            ),
            const SizedBox(height: AldiaSpace.s),
            Text(
              s.text(
                'AlDía la usa para mostrarte los reportes cerca de ti y ubicar '
                'los problemas que reportas. Solo se publica el punto de cada '
                'reporte que envías.',
              ),
              textAlign: TextAlign.center,
              style: theme.textTheme.bodyLarge?.copyWith(
                color: theme.colorScheme.onSurfaceVariant,
              ),
            ),
            const SizedBox(height: AldiaSpace.l),
            FilledButton(
              style: FilledButton.styleFrom(
                minimumSize: const Size(AldiaSpace.target, AldiaSpace.target),
              ),
              onPressed: () => Navigator.of(context).pop(true),
              child: Text(s.text('Continuar')),
            ),
            const SizedBox(height: AldiaSpace.s),
            TextButton(
              style: TextButton.styleFrom(
                minimumSize: const Size(AldiaSpace.target, AldiaSpace.target),
              ),
              onPressed: () => Navigator.of(context).pop(false),
              child: Text(s.text('Ahora no')),
            ),
          ],
        ),
      ),
    );
  }
}
