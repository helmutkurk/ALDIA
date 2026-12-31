import 'dart:async';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../core/strings.dart';
import '../../data/clusters_api.dart';
import '../../data/report.dart';
import '../../data/report_repository.dart';
import '../../services/haptics.dart';
import '../../widgets/routes.dart';
import '../changelog/changelog.dart';
import '../citizen/citizen_screens.dart';
import '../coach_marks/home_tour.dart';
import '../detail/report_detail_screen.dart';
import '../drafts/draft_record.dart';
import '../drafts/draft_store.dart';
import '../mine/my_reports_screen.dart';
import '../onboarding/onboarding_screen.dart';
import '../report/report_flow_screen.dart';
import 'bottom_navigation_reselect.dart';
import 'explore_query.dart';
import 'explore_reports.dart';
import 'home_landing.dart';
import 'home_navigation.dart';
import 'location_prompt.dart';

/// Nearby reports as a map or a list, with filters and the report button.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key, this.changelog});

  /// Pending "Novedades" to show once. Null in tests.
  final ChangelogController? changelog;

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  HomeTab _tab = HomeTab.home;
  bool _exploring = false;
  late final ExploreQuery _explore;
  late Future<int?> _resolved;
  // Tabs are built on first visit and then kept (map camera, scroll position).
  final _visited = <HomeTab>{HomeTab.home};
  int _mineToken = 0;

  DraftRecord? _draft;
  int _locationToken = 0;
  final _tour = HomeTourKeys();

  @override
  void initState() {
    super.initState();
    // Lives as long as Inicio, so filters survive closing Explorar.
    _explore = ExploreQuery(
      repository: context.read<ReportRepository>(),
      clusters: context.read<ClustersApi?>(),
    );
    _resolved = _loadResolved();
    unawaited(_loadDraft());
    unawaited(_observeMine());
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) unawaited(_openPrompts());
    });
  }

  /// One at a time: «Novedades» first, then the location prompt.
  Future<void> _openPrompts() async {
    await showChangelogIfNeeded(context, widget.changelog);
    if (!mounted) return;
    if (await showLocationPromptIfNeeded(context) && mounted) {
      // Recenter the Inicio map preview on the new position.
      setState(() => _locationToken++);
    }
    if (mounted) await _showHomeTour();
  }

  /// Coach marks over Inicio (CC-TASK-117): once, or again from Perfil.
  Future<void> _showHomeTour({bool force = false}) => showTourIfNeeded(
    context,
    CoachMarkTours.home,
    homeTourMarks(context, _tour),
    force: force,
  );

  void _replayHomeTour() {
    setState(() {
      _tab = HomeTab.home;
      _exploring = false;
    });
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) unawaited(_showHomeTour(force: true));
    });
  }

  void _openExplore() {
    setState(() => _exploring = true);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      unawaited(
        showTourIfNeeded(
          context,
          CoachMarkTours.explore,
          exploreTourMarks(context, _tour),
        ),
      );
    });
  }

  @override
  void dispose() {
    _explore.dispose();
    super.dispose();
  }

  Future<int?> _loadResolved() async {
    try {
      return await context.read<ReportRepository>().resolvedCount();
    } catch (_) {
      return null;
    }
  }

  Future<void> _observeMine() async {
    try {
      await context.read<ReportRepository>().mine();
    } catch (_) {
      /* The inbox remains available offline. */
    }
  }

  int _draftLoadToken = 0;

  Future<void> _loadDraft() async {
    final token = ++_draftLoadToken;
    try {
      final drafts = await context.read<DraftStore?>()?.loadAll();
      if (mounted && token == _draftLoadToken) {
        setState(() => _draft = drafts?.firstOrNull);
      }
    } catch (_) {
      if (mounted && token == _draftLoadToken) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(S.of(context).storageError)));
      }
    }
  }

  void _reload() {
    setState(() {
      _resolved = _loadResolved();
    });
    unawaited(_explore.retry());
    unawaited(_observeMine());
  }

  void _open(Report report) =>
      AldiaRoute.open<void>(context, ReportDetailScreen(report: report));

  Future<void> _startReport([DraftRecord? draft]) async {
    await AldiaRoute.open<void>(context, ReportFlowScreen(draft: draft));
    if (!mounted) return;
    setState(() => _mineToken++);
    _reload();
    unawaited(_loadDraft());
  }

  Widget _body(HomeTab tab) {
    if (!_visited.contains(tab)) return const SizedBox.shrink();
    return switch (tab) {
      HomeTab.home =>
        _exploring
            ? ExploreReports(
                query: _explore,
                onOpen: _open,
                onBack: () => setState(() => _exploring = false),
                controlsKey: _tour.exploreControls,
              )
            : Landing(
                resolved: _resolved,
                // Both only grow, so the sum changes whenever either does.
                reloadToken: _mineToken + _locationToken,
                onExplore: _openExplore,
                onReport: _startReport,
                reportKey: _tour.report,
                mapKey: _tour.map,
              ),
      HomeTab.notices => NoticesScreen(onOpen: _open),
      HomeTab.mine => MyReportsScreen(
        embedded: true,
        active: _tab == HomeTab.mine,
        reloadToken: _mineToken,
      ),
      HomeTab.profile => ProfileScreen(
        onTour: _replayHomeTour,
        onCleared: () {
          setState(() => _mineToken++);
          _reload();
          unawaited(_loadDraft());
        },
      ),
      HomeTab.report => const SizedBox.shrink(),
    };
  }

  @override
  Widget build(BuildContext context) {
    final exploring = _tab == HomeTab.home && _exploring;
    return Scaffold(
      // Explorar draws its own floating controls over a full-screen map.
      appBar: exploring
          ? null
          // All tabs, Inicio included: light header from the theme
          // (decision 15, Figma), matching Inicio's white hero.
          : AppBar(
              title: switch (_tab) {
                HomeTab.home => const _Wordmark(),
                HomeTab.notices => Text(S.of(context).text('Avisos')),
                HomeTab.mine => Text(S.of(context).myReports),
                _ => Text(S.of(context).text('Perfil')),
              },
              actions: [
                if (_tab == HomeTab.home)
                  IconButton(
                    tooltip: S.of(context).onboardingInfo,
                    icon: const Icon(Icons.info_outline),
                    onPressed: () => showOnboardingGuide(context),
                  ),
              ],
            ),
      body: Column(
        children: [
          if (_draft case final draft? when _tab == HomeTab.home && !exploring)
            ConstrainedBox(
              constraints: BoxConstraints(
                maxHeight: MediaQuery.sizeOf(context).height * 0.3,
              ),
              child: SingleChildScrollView(
                child: DraftBanner(
                  draft: draft,
                  onTap: () => _startReport(draft),
                ),
              ),
            ),
          Expanded(
            child: IndexedStack(
              index: _tab.index,
              children: [for (final tab in HomeTab.values) _body(tab)],
            ),
          ),
        ],
      ),
      bottomNavigationBar: ListenableBuilder(
        listenable: context.read<ReportRepository>().local,
        builder: (context, _) => HomeNavigationBar(
          key: _tour.navigation,
          hasReportChanges: context
              .read<ReportRepository>()
              .local
              .changedOwnIds
              .isNotEmpty,
          selected: _tab,
          onSelected: (tab) {
            unawaited(HapticsHelper.light());
            if (tab == HomeTab.report) {
              unawaited(_startReport());
              return;
            }
            if (tab == _tab) {
              BottomNavigationReselect.scrollToTop(switch (tab) {
                HomeTab.home =>
                  _exploring
                      ? BottomNavigationReselect.exploreListScrollController
                      : BottomNavigationReselect.landingScrollController,
                HomeTab.notices =>
                  BottomNavigationReselect.noticesScrollController,
                HomeTab.mine => BottomNavigationReselect.mineScrollController,
                _ => BottomNavigationReselect.profileScrollController,
              }, reduceMotion: MediaQuery.disableAnimationsOf(context));
              return;
            }
            setState(() {
              _tab = tab;
              _visited.add(tab);
              if (tab == HomeTab.mine) _mineToken++;
            });
            if (tab == HomeTab.notices) {
              unawaited(_observeMine());
            }
          },
        ),
      ),
    );
  }
}

/// AlDía wordmark at the top left of Inicio, in the app bar title slot.
/// Fixed size (368:116) so the bar does not jump while the image loads; read
/// as «AlDía» by screen readers. 102 px wide is below the brand guide's 112 px
/// minimum, chosen on purpose for a lighter app bar.
class _Wordmark extends StatelessWidget {
  const _Wordmark();

  @override
  Widget build(BuildContext context) => Image.asset(
    Theme.of(context).brightness == Brightness.dark
        ? 'assets/brand/aldia-wordmark-on-dark.png'
        : 'assets/brand/aldia-wordmark-on-light.png',
    width: 102,
    height: 32,
    semanticLabel: S.of(context).appName,
  );
}
