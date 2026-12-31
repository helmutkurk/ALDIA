import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../core/app_preferences.dart';
import '../../core/strings.dart';
import 'coach_marks.dart';

/// Ids of the tours, used for their "seen" flags.
abstract final class CoachMarkTours {
  static const home = 'home';
  static const explore = 'explore';
}

/// Targets of the Inicio and Explorar tours (CC-TASK-117). Home owns one
/// instance and hangs each key on the matching widget.
class HomeTourKeys {
  /// «Reportar un problema» on Inicio.
  final report = GlobalKey(debugLabel: 'tour report');

  /// The map preview card on Inicio.
  final map = GlobalKey(debugLabel: 'tour map');

  /// The whole bottom navigation; steps highlight one slot each.
  final navigation = GlobalKey(debugLabel: 'tour navigation');

  /// The floating back / Mapa-Lista / filters row of Explorar.
  final exploreControls = GlobalKey(debugLabel: 'tour explore controls');
}

/// Slots of the bottom navigation, in order (see `HomeTab`).
const _navigationSlots = 5;

/// Inicio: report button, map preview, then the bottom navigation.
List<CoachMark> homeTourMarks(BuildContext context, HomeTourKeys keys) {
  final s = S.of(context);
  // The bar reaches under the system gesture area; keep the spot above it.
  final inset = MediaQuery.viewPaddingOf(context).bottom;
  Rect Function(Rect) slot(int index) => (bar) {
    final width = bar.width / _navigationSlots;
    return Rect.fromLTWH(
      bar.left + width * index,
      bar.top,
      width,
      math.max(0, bar.height - inset),
    );
  };
  return [
    CoachMark(
      target: keys.report,
      title: s.text(S.coachReportTitle),
      body: s.text(S.coachReportBody),
    ),
    CoachMark(
      target: keys.map,
      title: s.text(S.coachMapTitle),
      body: s.text(S.coachMapBody),
    ),
    CoachMark(
      target: keys.navigation,
      area: slot(2),
      title: s.text(S.coachNavReportTitle),
      body: s.text(S.coachNavReportBody),
    ),
    CoachMark(
      target: keys.navigation,
      area: slot(1),
      title: s.text('Avisos'),
      body: s.text(S.coachNoticesBody),
    ),
    CoachMark(
      target: keys.navigation,
      area: slot(3),
      title: s.myReports,
      body: s.text(S.coachMineBody),
    ),
    CoachMark(
      target: keys.navigation,
      area: slot(4),
      title: s.text('Perfil'),
      body: s.text(S.coachProfileBody),
    ),
  ];
}

/// Explorar: the Mapa / Lista switch, the filters and the way back.
List<CoachMark> exploreTourMarks(BuildContext context, HomeTourKeys keys) {
  final s = S.of(context);
  // Matches the 52 dp round buttons at both ends of the controls row.
  const button = 52.0;
  return [
    CoachMark(
      target: keys.exploreControls,
      area: (row) => Rect.fromCenter(
        center: row.center,
        width: math.max(0, math.min(row.width - button * 2 - 16, 200)),
        height: row.height,
      ),
      title: s.text(S.coachModeTitle),
      body: s.text(S.coachModeBody),
    ),
    CoachMark(
      target: keys.exploreControls,
      area: (row) =>
          Rect.fromLTWH(row.right - button, row.top, button, row.height),
      title: s.filtersTitle,
      body: s.text(S.coachFiltersBody),
    ),
    CoachMark(
      target: keys.exploreControls,
      area: (row) => Rect.fromLTWH(row.left, row.top, button, row.height),
      title: s.backToHome,
      body: s.text(S.coachBackBody),
    ),
  ];
}

/// Shows the tour [id] once per device: it is remembered when finished or
/// skipped. [force] replays it (from Perfil) whatever the flag says.
Future<void> showTourIfNeeded(
  BuildContext context,
  String id,
  List<CoachMark> marks, {
  bool force = false,
}) async {
  final preferences = context.read<AppPreferences?>();
  if (!force && (preferences == null || preferences.coachMarksSeen(id))) {
    return;
  }
  // Not remembered when nothing could be shown (targets off screen).
  if (await showCoachMarks(context, marks) == null) return;
  await preferences?.markCoachMarksSeen(id);
}
