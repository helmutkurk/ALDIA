import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../../core/strings.dart';
import '../../core/theme.dart';

/// One step of a coach mark tour: the widget to highlight and what it does.
class CoachMark {
  const CoachMark({
    required this.target,
    required this.title,
    required this.body,
    this.area,
  });

  /// Key of the widget to highlight. Steps whose widget is not on screen are
  /// left out of the tour.
  final GlobalKey target;
  final String title;
  final String body;

  /// Narrows the highlight to part of the target (for example one slot of the
  /// bottom navigation), given the target's bounds in global coordinates.
  final Rect Function(Rect bounds)? area;
}

/// Default time a step stays before the tour moves on by itself.
const coachMarkStepDuration = Duration(seconds: 6);

/// Shows [marks] one at a time over a dimmed screen with a spotlight on each
/// target. Steps move on by themselves after [stepDuration] (not with a screen
/// reader, so nothing changes while it reads), on «Siguiente» and on a tap on
/// the dimmed area. Returns true when the last step was reached, false when
/// skipped («Saltar», back), and null without showing anything when no target
/// is on screen.
Future<bool?> showCoachMarks(
  BuildContext context,
  List<CoachMark> marks, {
  Duration stepDuration = coachMarkStepDuration,
}) async {
  final visible = marks.where((mark) => _boundsOf(mark) != null).toList();
  if (visible.isEmpty) return null;
  final reduceMotion = MediaQuery.disableAnimationsOf(context);
  final done = await Navigator.of(context, rootNavigator: true).push<bool>(
    PageRouteBuilder<bool>(
      opaque: false,
      barrierDismissible: false,
      transitionDuration: reduceMotion
          ? Duration.zero
          : const Duration(milliseconds: 200),
      reverseTransitionDuration: reduceMotion
          ? Duration.zero
          : const Duration(milliseconds: 150),
      pageBuilder: (context, _, _) =>
          CoachMarksView(marks: visible, stepDuration: stepDuration),
      transitionsBuilder: (context, animation, _, child) =>
          FadeTransition(opacity: animation, child: child),
    ),
  );
  return done ?? false;
}

/// Global bounds of the mark's target, or null when it is not laid out.
Rect? _boundsOf(CoachMark mark) {
  final object = mark.target.currentContext?.findRenderObject();
  if (object is! RenderBox || !object.attached || !object.hasSize) return null;
  final bounds = object.localToGlobal(Offset.zero) & object.size;
  if (bounds.isEmpty) return null;
  return mark.area?.call(bounds) ?? bounds;
}

/// The tour itself, shown by [showCoachMarks] in its own route.
class CoachMarksView extends StatefulWidget {
  const CoachMarksView({
    super.key,
    required this.marks,
    this.stepDuration = coachMarkStepDuration,
  });

  final List<CoachMark> marks;
  final Duration stepDuration;

  @override
  State<CoachMarksView> createState() => _CoachMarksViewState();
}

class _CoachMarksViewState extends State<CoachMarksView>
    with SingleTickerProviderStateMixin {
  late final AnimationController _timer = AnimationController(
    vsync: this,
    duration: widget.stepDuration,
  )..addStatusListener(_onTimer);
  int _index = 0;
  bool _moving = false;

  bool get _last => _index == widget.marks.length - 1;

  /// A screen reader user moves on by themselves.
  bool get _auto => !MediaQuery.accessibleNavigationOf(context);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_auto) {
      if (!_timer.isAnimating && !_moving) _timer.forward();
    } else {
      _timer.stop();
    }
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _reveal();
    });
  }

  @override
  void dispose() {
    _timer.dispose();
    super.dispose();
  }

  void _onTimer(AnimationStatus status) {
    if (status == AnimationStatus.completed) _next();
  }

  void _finish(bool done) {
    _timer.stop();
    Navigator.of(context).pop(done);
  }

  Future<void> _next() async {
    if (_moving) return;
    if (_last) return _finish(true);
    _moving = true;
    _timer.stop();
    setState(() => _index++);
    await _reveal();
    _moving = false;
    if (!mounted) return;
    if (_auto) _timer.forward(from: 0);
  }

  /// Scrolls the current target into view, then redraws the spotlight on it.
  Future<void> _reveal() async {
    final target = widget.marks[_index].target.currentContext;
    if (target != null && target.mounted) {
      await Scrollable.ensureVisible(
        target,
        alignment: 0.5,
        duration: MediaQuery.disableAnimationsOf(context)
            ? Duration.zero
            : const Duration(milliseconds: 250),
        alignmentPolicy: ScrollPositionAlignmentPolicy.explicit,
      );
    }
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.sizeOf(context);
    final padding = MediaQuery.paddingOf(context);
    final reduceMotion = MediaQuery.disableAnimationsOf(context);
    final mark = widget.marks[_index];
    final bounds = _boundsOf(mark);
    final hole = bounds?.inflate(AldiaSpace.xs);
    final scrim = Colors.black.withValues(alpha: 0.72);

    // The card goes on the side of the target with more room.
    const gap = AldiaSpace.m;
    final width = math.min(size.width - AldiaSpace.l * 2, 360.0);
    final center = hole?.center.dx ?? size.width / 2;
    final left = (center - width / 2)
        .clamp(
          AldiaSpace.l,
          math.max(AldiaSpace.l, size.width - AldiaSpace.l - width),
        )
        .toDouble();
    final above = hole == null ? 0.0 : hole.top - padding.top;
    final below = hole == null
        ? size.height
        : size.height - hole.bottom - padding.bottom;
    final placeBelow = below >= above;
    // With little room (large text, small screens) the card may cover part
    // of the target rather than leave the screen.
    final screenRoom = size.height - padding.vertical - gap * 2;
    final room = math.min(
      screenRoom,
      math.max(
        math.min(280.0, screenRoom),
        (placeBelow ? below : above) - gap * 2,
      ),
    );

    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _finish(false);
      },
      child: Stack(
        children: [
          Positioned.fill(
            child: ExcludeSemantics(
              child: GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: _next,
                child: TweenAnimationBuilder<Rect?>(
                  tween: RectTween(end: hole),
                  duration: reduceMotion
                      ? Duration.zero
                      : const Duration(milliseconds: 250),
                  curve: Curves.easeOutCubic,
                  builder: (context, rect, _) => CustomPaint(
                    painter: SpotlightPainter(
                      hole: rect,
                      color: scrim,
                      ring: Colors.white,
                    ),
                  ),
                ),
              ),
            ),
          ),
          Positioned(
            left: left,
            width: width,
            top: placeBelow && hole != null
                ? math.min(
                    hole.bottom + gap,
                    size.height - padding.bottom - gap - room,
                  )
                : null,
            bottom: placeBelow
                ? null
                : math.min(
                    size.height - hole!.top + gap,
                    size.height - padding.top - gap - room,
                  ),
            child: hole == null
                ? const SizedBox.shrink()
                : ConstrainedBox(
                    constraints: BoxConstraints(maxHeight: room),
                    child: _card(context),
                  ),
          ),
          if (hole == null)
            Center(
              child: SizedBox(width: width, child: _card(context)),
            ),
        ],
      ),
    );
  }

  Widget _card(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final s = S.of(context);
    final mark = widget.marks[_index];
    const buttonSize = Size(AldiaSpace.target, AldiaSpace.target);
    return Material(
      color: scheme.surface,
      elevation: 6,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AldiaRadius.card),
      ),
      clipBehavior: Clip.antiAlias,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(
          AldiaSpace.l,
          AldiaSpace.l,
          AldiaSpace.l,
          AldiaSpace.s,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Only the text scrolls (large text), so the buttons stay visible.
            Flexible(
              child: SingleChildScrollView(
                child: Semantics(
                  liveRegion: true,
                  container: true,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text(
                        s.coachStep(_index + 1, widget.marks.length),
                        style: theme.textTheme.labelMedium?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                      const SizedBox(height: AldiaSpace.xs),
                      Semantics(
                        header: true,
                        child: Text(
                          mark.title,
                          style: theme.textTheme.titleMedium,
                        ),
                      ),
                      const SizedBox(height: AldiaSpace.xs),
                      Text(
                        mark.body,
                        style: theme.textTheme.bodyMedium?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            if (_auto) ...[
              const SizedBox(height: AldiaSpace.m),
              ExcludeSemantics(
                child: AnimatedBuilder(
                  animation: _timer,
                  builder: (context, _) => LinearProgressIndicator(
                    value: _timer.value,
                    minHeight: 3,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
            ],
            const SizedBox(height: AldiaSpace.s),
            Wrap(
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: AldiaSpace.s,
              children: [
                TextButton(
                  style: TextButton.styleFrom(minimumSize: buttonSize),
                  onPressed: () => _finish(false),
                  child: Text(s.text(S.coachSkip)),
                ),
                FilledButton(
                  style: FilledButton.styleFrom(minimumSize: buttonSize),
                  onPressed: _next,
                  child: Text(_last ? s.text(S.coachDone) : s.next),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

/// Dims everything except a rounded hole around [hole], ringed in [ring].
class SpotlightPainter extends CustomPainter {
  const SpotlightPainter({
    required this.hole,
    required this.color,
    required this.ring,
  });

  final Rect? hole;
  final Color color;
  final Color ring;

  @override
  void paint(Canvas canvas, Size size) {
    final screen = Path()..addRect(Offset.zero & size);
    final rect = hole;
    if (rect == null) {
      canvas.drawPath(screen, Paint()..color = color);
      return;
    }
    final radius = Radius.circular(
      math.min(AldiaRadius.card, rect.shortestSide / 2),
    );
    final spot = RRect.fromRectAndRadius(rect, radius);
    canvas.drawPath(
      Path.combine(PathOperation.difference, screen, Path()..addRRect(spot)),
      Paint()..color = color,
    );
    canvas.drawRRect(
      spot,
      Paint()
        ..color = ring
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2,
    );
  }

  @override
  bool shouldRepaint(SpotlightPainter old) =>
      old.hole != hole || old.color != color || old.ring != ring;
}
