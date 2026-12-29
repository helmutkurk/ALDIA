import 'leaflet/dist/leaflet.css';
import './styles/tokens.css';
import './styles/app.css';
import { createApiClient } from './api.js';
import { createReportMap } from './map.js';
import { createDashboard } from './dashboard.js';
import { createPlaceSearch } from './geocoder.js';
import { createReportPage } from './report.js';
import { createRouter, parseRoute } from './router.js';
import { createPanel } from './panel.js';
import { createReportDetails } from './report-details.js';
import { element } from './dom.js';
import { createStore, filterReports } from './state.js';
import { parseFilters, filtersHash } from './filters.js';
import { createStaffSession, createStaffPanel } from './staff.js';
import { getAdjacentReport } from './adjacent-report.js';
import { createSelection } from './selected-report.js';
import { region } from './region.js';
import { zoneById } from './zones.js';
import { createSiteHeader } from './header.js';
import { mountPortal } from './mount.js';
import { createTriage } from './triage.js';
import { ui, t } from './i18n.js';
import { loadWorkspace } from './workspace-load.js';
import { createMapKpis } from './map-kpis.js';
import { createLanding } from './landing.js';
import { createMapEmptyNotice } from './map-empty.js';
import { locale } from './locale.js';

/** Set for this tab when a visitor chooses the public map instead of signing in. */
const PUBLIC_KEY = 'aldia-public-map';

document.documentElement.lang = locale;
document.title = `${t.appName} · ${t.portalTitle}`;

// The city and its neighbours. A linked view outside this area, or wider
// than about one city, opens on the default city view instead.
const CITY_AREA = region.area;
const MAX_SPAN = 0.6;

/** @param {number[] | undefined} bbox @returns {number[] | undefined} */
export function cityBounds(bbox) {
  if (!bbox) return undefined;
  const [west, south, east, north] = bbox;
  const lon = (west + east) / 2;
  const lat = (south + north) / 2;
  const inside =
    lon >= CITY_AREA.west &&
    lon <= CITY_AREA.east &&
    lat >= CITY_AREA.south &&
    lat <= CITY_AREA.north;
  return inside && east - west <= MAX_SPAN && north - south <= MAX_SPAN
    ? bbox
    : undefined;
}

/** True when this tab already chose the public map, so a reload or a language change does not
 * ask again. */
function chosePublic() {
  try {
    return window.sessionStorage.getItem(PUBLIC_KEY) === '1';
  } catch {
    return false; // Storage blocked: sign-in simply shows again.
  }
}
/** @param {boolean} chosen */
function rememberPublic(chosen) {
  try {
    if (chosen) window.sessionStorage.setItem(PUBLIC_KEY, '1');
    else window.sessionStorage.removeItem(PUBLIC_KEY);
  } catch {
    // Storage blocked: nothing to remember.
  }
}

/** Compose the retained workspace and cancellable pages. Factories avoid tiles in tests.
 * @param {object} options
 */
export function createPortal({
  mapElement,
  panelElement,
  api,
  mapFactory = createReportMap,
  pageElement,
  workspaceElement,
  headerElement,
  locationMapFactory,
  landingElement,
  staff = createStaffSession(),
}) {
  api ??= createApiClient({ staff });
  const store = createStore();
  const { bbox: linkedBounds, ...initial } = parseFilters(window.location.hash);
  const initialBounds = cityBounds(linkedBounds);
  if (Object.keys(initial).length)
    store.setFilters({ category: '', resolution: '', ...initial });
  let timer, controller, page, returnFocus, router;
  let generation = 0,
    destroyed = false,
    active = true,
    needsLoad = true,
    applyingRoute = false,
    currentRoute;
  const side = element('section', 'selected-report');
  const staffRoot = element('div', 'staff-root');
  staffRoot.id = 'staff-access';
  staffRoot.dataset.pitch = `${ui.landing.headline}\n\n${ui.landing.sub}`;
  const staffPanel = createStaffPanel(staffRoot, staff, api);
  staffRoot.hidden = true;
  // With a zone chosen, the list covers that zone's box, not whatever else the map shows.
  const query = () => {
    const filters = store.getState().filters;
    const bbox = zoneById(filters.zone)?.bbox ?? map.getBbox();
    return { ...filters, bbox: [...bbox] };
  };
  const selection = createSelection(side, {
    api,
    staff,
    getScope: query,
    onSaved: scheduleLoad,
  });
  const syncHash = () => {
    if (pageElement && active && currentRoute === 'map' && !applyingRoute)
      window.history.replaceState(null, '', filtersHash('#/', query()));
  };
  // The zone filter only moves the map and draws the outline; the list follows the map area.
  let shownZone = '';
  const syncZone = (id = '', fit = true) => {
    if (id === shownZone) return;
    shownZone = id;
    map.showZone?.(zoneById(id) ?? null, { fit });
  };
  const getAdjacent = (id, direction, signal) =>
    getAdjacentReport(api, query, id, direction, signal);
  function scheduleLoad() {
    if (destroyed) return;
    needsLoad = true;
    if (!active) return;
    clearTimeout(timer);
    controller?.abort();
    const current = ++generation;
    store.startLoading();
    timer = setTimeout(async () => {
      controller = new AbortController();
      const own = controller;
      await loadWorkspace({
        api,
        map,
        store,
        side,
        filters: query(),
        signal: own.signal,
        isCurrent: () => !destroyed && current === generation,
        onLoaded: () => {
          needsLoad = false;
        },
        reload: scheduleLoad,
      });
      // Summary strip: same scope as the list; a failure only blanks the numbers.
      if (api.getStats && !own.signal.aborted)
        api
          .getStats(query(), { signal: own.signal })
          .then((stats) => {
            if (current === generation) kpis.render(stats);
          })
          .catch(() => {
            if (current === generation) kpis.render(null);
          });
    }, 300);
  }
  const map = mapFactory(mapElement, {
    onBoundsChange: () => {
      if (applyingRoute) return;
      store.setOffset(0);
      syncHash();
      scheduleLoad();
    },
    onSelect: (id) => {
      store.selectReport(id);
      selection.showReport(id);
    },
    onCluster: selection.showCluster,
    detailsFactory: (report) =>
      createReportDetails(report, { api, signal: controller?.signal }),
  });
  const mapEmpty = createMapEmptyNotice(mapElement.parentElement, {
    onShowCity: () => {
      // The whole city means no zone either.
      const { zone, ...rest } = store.getState().filters;
      if (zone) {
        store.setFilters(rest);
        syncZone('');
      }
      map.showStart?.();
    },
    onClearFilters: () => {
      const { sort } = store.getState().filters;
      store.setFilters(sort ? { sort } : {});
      syncZone('');
      store.setOffset(0);
      syncHash();
      scheduleLoad();
    },
  });
  const panel = createPanel(panelElement, {
    api,
    onFiltersChange(filters) {
      store.setFilters(filters);
      syncZone(filters.zone);
      syncHash();
      scheduleLoad();
    },
    onSelect(id) {
      store.selectReport(id);
      map.focusReport(
        id,
        store.getState().reports.find((report) => report.id === id),
      );
      selection.showReport(id);
    },
    getScope: query,
    onRetry: scheduleLoad,
    onPage(offset) {
      store.setOffset(offset);
      scheduleLoad();
    },
  });
  panelElement.querySelector('.panel-header').after(staffRoot);
  panelElement.querySelector('.results').before(side);
  const kpiRoot = element('section');
  // Outside the list panel: the panel never contains SVG (see municipal tests).
  panelElement.before(kpiRoot);
  const kpis = createMapKpis(kpiRoot);
  // Sign-in is the first screen (Isabel, 2026-12-29). It also opens from "Iniciar sesión" in the
  // sidebar, after "Cerrar sesión" and when the session expires.
  let landing = null;
  function openLanding({ expired = false, ready } = {}) {
    if (!landingElement || landing?.isOpen()) return;
    landingElement.hidden = false;
    landing = createLanding(landingElement, {
      api,
      staff,
      expired,
      ready,
      hide: [headerElement, workspaceElement?.parentElement].filter(Boolean),
      onClose(reason) {
        if (reason === 'destroyed') return;
        rememberPublic(reason === 'public');
        // Signing in leads to the map, also from another page. After an expired session the
        // person continues on the page they were on.
        if (
          reason === 'login' &&
          !expired &&
          parseRoute(window.location.hash).name !== 'map'
        )
          window.location.hash = filtersHash('#/', {
            state_group: 'open',
            sort: 'oldest',
          });
        map.invalidateSize?.();
        if (reason === 'restored') return;
        // Keyboard and screen-reader users continue at the page title, not at the logo.
        const heading = panelElement?.querySelector('h1');
        if (heading) {
          heading.tabIndex = -1;
          heading.focus({ preventScroll: true });
        }
      },
    });
  }
  if (!chosePublic()) openLanding({ ready: staffPanel.ready });
  let loggingOut = false;
  async function logout() {
    if (loggingOut) return;
    loggingOut = true;
    try {
      if (!staff.getToken?.()) await api.logout?.();
      staff.clear();
    } catch (error) {
      if (error.status === 401) staff.clear();
    } finally {
      loggingOut = false;
    }
  }
  const toggle = element('button', 'map-toggle', ui.showMap);
  toggle.type = 'button';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-label', ui.mapToggle);
  toggle.addEventListener('click', () => {
    const shown = mapElement.parentElement.classList.toggle('map-visible');
    toggle.setAttribute('aria-expanded', String(shown));
    toggle.textContent = shown ? ui.showList : ui.showMap;
    if (shown) map.invalidateSize?.();
    else panelElement.scrollTo?.(0, 0);
  });
  // Phones show the list first; the toggle lives outside the scrolling panel.
  panelElement.before(toggle);
  const header = headerElement
    ? createSiteHeader(headerElement, {
        onLogout: logout,
        onStaff() {
          if (landingElement) {
            openLanding();
            return true;
          }
          staffRoot.hidden = !staffRoot.hidden;
          const details = staffRoot.querySelector('details');
          if (details) details.open = !staffRoot.hidden;
          // On phones the list may hide the panel behind the map view.
          mapElement.parentElement.classList.remove('map-visible');
          toggle.setAttribute('aria-expanded', 'false');
          toggle.textContent = ui.showMap;
          if (staffRoot.hidden) return false;
          staffRoot.scrollIntoView?.({ block: 'start' });
          [...staffRoot.querySelectorAll('input, button')]
            .find((control) => !control.closest('[hidden]'))
            ?.focus();
          return true;
        },
      })
    : null;
  const searchRoot = element('div', 'search-root');
  panelElement.querySelector('.panel-header').after(searchRoot);
  const search = createPlaceSearch(searchRoot, {
    onSelect: (place) => map.flyToPlace(place),
  });
  let previousReports, previousFilters;
  const unsubscribe = store.subscribe((state) => {
    panel.render(state);
    mapEmpty.render(state);
    header?.update(query());
    if (
      state.reports !== previousReports ||
      state.filters !== previousFilters
    ) {
      if (!api.getClusters)
        map.renderReports(filterReports(state.reports, state.filters));
      previousReports = state.reports;
      previousFilters = state.filters;
    }
  });
  function renderRoute(route) {
    const { bbox, ...parsed } = parseFilters(window.location.hash);
    const before = store.getState().filters;
    store.setFilters({ category: '', resolution: '', ...parsed });
    if (before !== store.getState().filters) needsLoad = true;
    applyingRoute = true;
    if (bbox && JSON.stringify(bbox) !== JSON.stringify(map.getBbox())) {
      map.setViewBounds?.(bbox);
      needsLoad = true;
    }
    if ((parsed.zone ?? '') !== shownZone) {
      syncZone(parsed.zone, !bbox);
      needsLoad = true;
    }
    applyingRoute = false;
    if (route.name === 'map' && currentRoute === 'map') {
      scheduleLoad();
      return;
    }
    currentRoute = route.name;
    header?.setRoute(route.name);
    page?.destroy();
    page = null;
    const wasActive = active;
    active = route.name === 'map';
    if (wasActive && !active) returnFocus = document.activeElement;
    workspaceElement.hidden = !active;
    pageElement.hidden = active;
    toggle.hidden = !active;
    if (active) panelElement.querySelector('.panel-header').after(staffRoot);
    else pageElement.before(staffRoot);
    if (active) {
      map.invalidateSize?.();
      if (needsLoad) scheduleLoad();
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
      if (window.location.hash === '#reports-list')
        panelElement.querySelector('#reports-list').focus();
    } else {
      clearTimeout(timer);
      controller?.abort();
      selection.clear();
      generation++;
      search.cancel();
      if (route.name === 'report')
        page = createReportPage(pageElement, {
          api,
          id: route.id,
          mapFactory: locationMapFactory,
          staff,
          filters: query(),
          getAdjacent,
          onChanged: () => {
            needsLoad = true;
          },
        });
      else if (route.name === 'dashboard')
        page = createDashboard(pageElement, { api, filters: query() });
      else if (route.name === 'triage')
        page = createTriage(pageElement, {
          api,
          staff,
          filters: query(),
          onChanged: () => {
            needsLoad = true;
          },
        });
      else {
        const heading = element('h1', '', t.pageNotFound);
        heading.tabIndex = -1;
        const back = element('a', '', t.backToMap);
        back.href = filtersHash('#/', query());
        pageElement.replaceChildren(heading, back);
        heading.focus();
      }
    }
  }
  if (initialBounds) {
    applyingRoute = true;
    map.setViewBounds?.(initialBounds);
    applyingRoute = false;
  }
  if (initial.zone) {
    applyingRoute = true;
    syncZone(initial.zone, !initialBounds);
    applyingRoute = false;
  }
  if (pageElement && workspaceElement) router = createRouter(renderRoute);
  else scheduleLoad();
  header?.setUser(staff.getUser?.() ?? null);
  let hadStaff = Boolean(staff.getRole?.() || staff.getToken?.());
  /** Staff start on the work that waits longest: open reports, oldest first (UI audit A2).
   * Only when the map has no filters of its own; the public keeps "most recent". */
  function staffWorkView() {
    const { bbox, ...parsed } = parseFilters(window.location.hash);
    if (parseRoute(window.location.hash).name !== 'map') return;
    if (Object.keys(parsed).length) return;
    window.history.replaceState(
      null,
      '',
      filtersHash('#/', { bbox, state_group: 'open', sort: 'oldest' }),
    );
  }
  const unsubscribeStaff = staff.subscribe(() => {
    const authenticated = Boolean(staff.getRole?.() || staff.getToken?.());
    if (!hadStaff && authenticated) staffWorkView();
    if (hadStaff && !authenticated) {
      // Same sign-in page after a logout and after an expired session, which says why.
      if (landingElement) openLanding({ expired: !loggingOut });
      else {
        staffRoot.hidden = false;
        staffRoot.querySelector('details').open = true;
      }
    }
    header?.setUser(staff.getUser?.() ?? null);
    hadStaff = authenticated;
    header?.setStaffOpen(!staffRoot.hidden);
    selection.clear();
    store.setReports({ items: [], total: 0 });
    map.renderClusters?.([]);
    needsLoad = true;
    if (router) {
      currentRoute = null;
      renderRoute(parseRoute(window.location.hash));
    } else scheduleLoad();
  });
  return {
    store,
    router,
    staff,
    destroy() {
      destroyed = true;
      generation++;
      clearTimeout(timer);
      controller?.abort();
      selection.clear();
      unsubscribeStaff();
      unsubscribe();
      mapEmpty.destroy();
      landing?.destroy();
      header?.destroy();
      toggle.remove();
      router?.destroy();
      page?.destroy();
      search.destroy();
      staffPanel.destroy();
      staffRoot.remove();
      staff.destroy();
      panel.destroy();
      map.destroy();
    },
  };
}
mountPortal(createPortal);
