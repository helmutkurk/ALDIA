import { region } from './region.js';
import { formatNumber } from './locale.js';
import { CATEGORIES } from './categories.js';
import { RESOLUTIONS, STATUSES, t, ui } from './i18n.js';
import { element } from './dom.js';
import { SHOWN_GROUPS } from './states.js';
import { filtersHash } from './filters.js';
import { createCsvExport } from './csv-export.js';
import {
  agesCard,
  kpiCards,
  explainCard,
  repairCard,
  statusDonut,
  trendCard,
  typesDonut,
} from './dashboard-panel.js';

// Pending and hidden reports never reach the portal, so they have no column.
const groups = SHOWN_GROUPS;
const PERIODS = Object.freeze([
  { id: '30', days: 30 },
  { id: '90', days: 90 },
  { id: 'all', days: 0 },
]);

/** Today's date in the municipality's timezone (not the staff device timezone). */
export function cityToday(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: region.timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const part = (type) => parts.find((item) => item.type === type).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
const shift = (day, delta) => {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
};
/** Inclusive window of `days` calendar days ending today, and the same-length window before it. */
export function periodDates(days, now = new Date()) {
  const end = cityToday(now);
  const start = shift(end, -(days - 1));
  return {
    current: { created_from: start, created_to: end },
    previous: {
      created_from: shift(start, -days),
      created_to: shift(start, -1),
    },
  };
}

/** Filtered municipal statistics (mockup "Panel2"). Calculations stay on the API.
 * Filters with their own dates are kept as they are; otherwise the period buttons decide.
 * @param {HTMLElement} root
 * @param {{api: ReturnType<import('./api.js').createApiClient>, filters: import('./api.js').ReportQuery, now?: () => Date}} options
 */
export function createDashboard(
  root,
  { api, filters, now = () => new Date() },
) {
  const custom = Boolean(filters.created_from || filters.created_to);
  const base = { ...filters };
  delete base.include_old;
  if (!custom) {
    delete base.created_from;
    delete base.created_to;
  }
  let period = custom ? 'custom' : '30';
  let controller;
  let generation = 0;
  let csvExport;
  const visibleGroups = filters.state_group ? [filters.state_group] : groups;
  root.classList.add('page--dashboard');

  /** Request scope for the selected period, and the previous one for the change figures. */
  function scopes() {
    if (period === 'custom') return { current: { ...filters }, previous: null };
    if (period === 'all')
      return { current: { ...base, include_old: true }, previous: null };
    const days = PERIODS.find((item) => item.id === period).days;
    const dates = periodDates(days, now());
    return {
      current: { ...base, ...dates.current, include_old: true },
      previous: { ...base, ...dates.previous, include_old: true },
    };
  }

  const back = element('a', 'back-link', t.backToMap);
  back.href = filtersHash('#/', filters);
  const title = element('h1', '', ui.stats.title);
  title.tabIndex = -1;
  const scope = element('p', 'dash-scope', ui.stats.scope);
  const titles = element('div', 'dash-titles');
  titles.append(back, title, scope);
  const tools = element('div', 'dash-tools');
  const periodGroup = element('div', 'stat-periods');
  periodGroup.setAttribute('role', 'group');
  periodGroup.setAttribute('aria-label', ui.stats.period);
  const periodButtons = PERIODS.map(({ id }) => {
    const button = element('button', '', ui.stats.periods[id]);
    button.type = 'button';
    button.addEventListener('click', () => {
      if (period === id) return;
      period = id;
      load();
    });
    periodGroup.append(button);
    return { id, button };
  });
  const exportSlot = element('div', 'dash-export');
  tools.append(periodGroup, exportSlot);
  const band = element('div', 'dash-band');
  band.append(titles, tools);
  const body = element('div', 'dash-body');

  /** Every link uses the same scope and replaces only its named dimension. */
  function listLink(text, patch = {}) {
    const link = element('a', '', text);
    link.href = filtersHash('#/', { ...filters, ...patch, offset: 0 });
    return link;
  }
  /** Legacy (v0.1) API: plain count bars. */
  function bars(heading, entries, counts, total, dimension) {
    const section = element('section', 'bar-section');
    section.append(element('h2', '', heading));
    const list = element('ul', 'bar-list');
    for (const { id, label } of entries) {
      const value = counts[id] ?? 0;
      const row = element('li');
      const link = listLink(`${label}: ${formatNumber(value)}`, {
        [dimension]: id,
      });
      link.className = 'bar-label';
      const meter = document.createElement('meter');
      meter.min = 0;
      meter.max = Math.max(total, 1);
      meter.value = value;
      meter.setAttribute('aria-label', `${label}: ${formatNumber(value)}`);
      meter.textContent = formatNumber(value);
      row.append(link, meter);
      list.append(row);
    }
    section.append(list);
    return section;
  }

  async function load() {
    controller?.abort();
    controller = new AbortController();
    const { signal } = controller;
    const current = ++generation;
    const isCurrent = () => current === generation;
    for (const { id, button } of periodButtons)
      button.setAttribute('aria-pressed', String(id === period));
    const { current: requestScope, previous: previousScope } = scopes();
    csvExport?.destroy();
    csvExport = createCsvExport({ api, filters: requestScope });
    exportSlot.replaceChildren(csvExport.render({ signal, isCurrent }));
    const loading = element('p', '', t.dashboardLoading);
    loading.setAttribute('role', 'status');
    body.replaceChildren(loading);
    root.replaceChildren(band, body);
    root.setAttribute('aria-busy', 'true');
    try {
      // A report received in the last 30 days can never wait longer than 30 days, so the
      // waiting figures always look at every report, not only at the chosen period.
      const [stats, previous, everything] = await Promise.all([
        api.getStats(requestScope, { signal }),
        previousScope
          ? api.getStats(previousScope, { signal }).catch((error) => {
              if (error.name === 'AbortError') throw error;
              return null; // Change figures are optional; the page still renders.
            })
          : Promise.resolve(null),
        previousScope
          ? api
              .getStats({ ...base, include_old: true }, { signal })
              .catch((error) => {
                if (error.name === 'AbortError') throw error;
                return null;
              })
          : Promise.resolve(null),
      ]);
      const ages = everything?.antiguedad_abiertos ?? stats.antiguedad_abiertos;
      if (!isCurrent()) return;
      const total = element(
        'p',
        'dashboard-total',
        t.totalReports(stats.total),
      );
      if (stats.recibidos === undefined) {
        body.replaceChildren(
          total,
          bars(
            t.byCategory,
            CATEGORIES,
            stats.by_category,
            stats.total,
            'category',
          ),
          bars(
            t.byStatus,
            STATUSES.map((id) => ({ id, label: t.statuses[id] })),
            stats.by_status,
            stats.total,
            'status',
          ),
          bars(
            t.byResolution,
            RESOLUTIONS.map((id) => ({ id, label: t.resolutions[id] })),
            stats.by_resolution,
            stats.total,
            'resolution',
          ),
        );
      } else {
        total.classList.add('sr-only');
        const shares = element('section', 'stat-grid-cards');
        shares.append(
          statusDonut(stats, visibleGroups, listLink),
          typesDonut(stats, listLink),
        );
        const times = element('section', 'stat-grid-cards');
        times.append(repairCard(stats.por_categoria), agesCard(ages));
        body.replaceChildren(
          total,
          kpiCards(stats, previous, previousScope ? period : null, ages),
          explainCard(),
          shares,
          trendCard(stats),
          times,
        );
      }
      title.focus({ preventScroll: true });
    } catch (error) {
      if (!isCurrent() || error.name === 'AbortError') return;
      const message = element('p', 'error-message', t.dashboardError);
      message.setAttribute('role', 'alert');
      const retry = element('button', 'retry-button', t.retry);
      retry.type = 'button';
      retry.addEventListener('click', load);
      body.replaceChildren(message, retry);
      root.replaceChildren(band, body);
    } finally {
      if (isCurrent()) root.setAttribute('aria-busy', 'false');
    }
  }
  load();
  return {
    destroy() {
      generation++;
      controller?.abort();
      csvExport?.destroy();
      root.replaceChildren();
      root.classList.remove('page--dashboard');
      root.removeAttribute('aria-busy');
    },
  };
}
