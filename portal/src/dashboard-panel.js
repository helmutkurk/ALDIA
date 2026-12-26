import { intlLocale, formatNumber } from './locale.js';
import { categoryLabel } from './categories.js';
import { element } from './dom.js';
import { t, ui } from './i18n.js';
import { GROUP_COLORS, SHOWN_GROUPS } from './states.js';

// Statistics cards in plain language for municipal staff (Isabel, 2026-12-15): no medians,
// percentiles or sample sizes on screen. The API still returns them; the CSV keeps the detail.
const SVG_NS = 'http://www.w3.org/2000/svg';
const whole = new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 0 });
const s = ui.stats;

const finite = (value) => typeof value === 'number' && Number.isFinite(value);
const safe = (value) => (Number.isSafeInteger(value) ? value : 0);
const count = (value) =>
  Number.isSafeInteger(value) ? whole.format(value) : t.dash.unavailable;
const percent = (value) =>
  finite(value) ? `${whole.format(value * 100)} %` : t.dash.unavailable;
/** Hours as whole days, the unit staff plan repairs in. */
export const daysText = (hours) => {
  if (!finite(hours)) return t.dash.unavailable;
  if (hours < 24) return s.underOneDay;
  return s.days(Math.round(hours / 24));
};

const svgNode = (tag, attrs = {}) => {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs))
    node.setAttribute(name, String(value));
  return node;
};

/** One KPI card. `foot` is a short sentence; `tone` colours it (good, bad or flat). */
function kpi(label, value, foot, { tone = 'flat', help, alert = false } = {}) {
  const card = element('article', `stat-kpi${alert ? ' stat-kpi--alert' : ''}`);
  const name = element('span', 'stat-kpi-label', label);
  if (help) card.title = help;
  card.append(name, element('span', 'stat-kpi-value', value));
  const footer = element('span', 'stat-kpi-foot');
  if (foot)
    footer.append(
      tone === 'flat'
        ? document.createTextNode(foot)
        : element('span', `stat-delta stat-delta--${tone}`, foot),
    );
  card.append(footer);
  if (help) card.append(element('span', 'stat-kpi-help', help));
  return card;
}

/** "25 % more than the previous 30 days": a count compared with the previous period. */
function countChange(now, before, period) {
  if (!Number.isSafeInteger(now) || !Number.isSafeInteger(before)) return null;
  const label = s.previousPeriod[period];
  if (now === before || before === 0)
    return now === before ? s.same(label) : null;
  const amount = `${whole.format((Math.abs(now - before) / before) * 100)} %`;
  return now > before ? s.more(amount, label) : s.less(amount, label);
}

/** "Before: 9 days", marked better or worse; `lowerIsBetter` for times. */
function compared(now, before, text, lowerIsBetter) {
  if (!finite(now) || !finite(before)) return { foot: null, tone: 'flat' };
  const shown = text(before);
  if (shown === text(now)) return { foot: s.before(shown), tone: 'flat' };
  const better = lowerIsBetter ? now < before : now > before;
  return {
    foot: `${better ? s.better : s.worse} · ${s.before(shown)}`,
    tone: better ? 'good' : 'bad',
  };
}

/** The four numbers that matter most.
 * @param {object} stats @param {object|null} previous @param {'30'|'90'|null} period */
/** "¿Qué significa cada número?" in plain words, under the KPI cards (UI audit A11). */
export function explainCard() {
  const box = element('details', 'stat-explain');
  box.append(element('summary', '', s.explainTitle));
  const list = element('dl');
  for (const [term, text] of s.explain)
    list.append(element('dt', '', term), element('dd', '', text));
  box.append(list);
  return box;
}

/** @param {object} stats @param {object|null} previous @param {string|null} period
 * @param {object} [ages] waiting reports by age, today and for every period */
export function kpiCards(
  stats,
  previous,
  period,
  ages = stats.antiguedad_abiertos,
) {
  const section = element('section', 'stat-kpis');
  section.setAttribute('aria-label', t.dash.kpiStrip);
  const p = period ? previous : null;
  const received = countChange(stats.recibidos, p?.recibidos, period);
  const resolved = compared(
    stats.tasa_resolucion,
    p?.tasa_resolucion,
    percent,
    false,
  );
  const repair = compared(
    stats.resolucion_horas?.median,
    p?.resolucion_horas?.median,
    daysText,
    true,
  );
  const late = safe(ages?.['>30']);
  const open = Object.values(ages ?? {}).reduce(
    (sum, value) => sum + safe(value),
    0,
  );
  const resolvedBase = Number.isSafeInteger(stats.tasa_resolucion_n)
    ? stats.tasa_resolucion_n
    : null;
  section.append(
    kpi(
      s.received,
      count(stats.recibidos),
      period ? (received ?? s.noComparison) : s.noComparison,
    ),
    kpi(
      s.resolvedShare,
      percent(stats.tasa_resolucion),
      resolved.foot ??
        (resolvedBase === null
          ? s.noComparison
          : s.resolvedOf(safe(stats.resueltos), resolvedBase)),
      { tone: resolved.tone },
    ),
    kpi(s.repairTime, daysText(stats.resolucion_horas?.median), repair.foot, {
      tone: repair.tone,
      help: s.repairTimeHelp,
    }),
    kpi(s.waitingLong, count(late), s.waitingOf(open), {
      alert: late > 0,
      help: period ? s.waitingNow : undefined,
    }),
  );
  return section;
}

const cardShell = (cls, title, sub) => {
  const card = element('article', `stat-card ${cls}`);
  const head = element('div', 'stat-card-head');
  const titles = element('div');
  titles.append(element('h2', '', title));
  if (sub) titles.append(element('p', 'stat-card-sub', sub));
  head.append(titles);
  card.append(head);
  return { card, head };
};

/** Pie (donut) chart with a legend that carries every number as text and links to the list.
 * @param {{cls: string, title: string, sub: string, keepZero?: boolean, slices: {label: string, value: number, color: string, patch: object}[]}} spec
 * @param {(text: string, patch: object) => HTMLAnchorElement} listLink */
export function donutCard(
  { cls, title, sub, slices, keepZero = false },
  listLink,
) {
  const { card } = cardShell(`stat-donut ${cls}`, title, sub);
  const shown = slices.filter((slice) => slice.value > 0);
  const total = shown.reduce((sum, slice) => sum + slice.value, 0);
  if (!total) {
    card.append(element('p', 'muted', s.noData));
    return card;
  }
  const body = element('div', 'stat-donut-body');
  const figure = element('div', 'stat-donut-figure');
  const svg = svgNode('svg', {
    viewBox: '0 0 120 120',
    class: 'stat-donut-chart',
    'aria-hidden': 'true',
  });
  const radius = 46;
  const length = 2 * Math.PI * radius;
  svg.append(
    svgNode('circle', { cx: 60, cy: 60, r: radius, class: 'stat-donut-track' }),
  );
  let offset = 0;
  for (const slice of shown) {
    const part = (slice.value / total) * length;
    const arc = svgNode('circle', {
      cx: 60,
      cy: 60,
      r: radius,
      class: 'stat-donut-slice',
      // A small gap between slices keeps neighbours apart without relying on colour.
      'stroke-dasharray': `${Math.max(0, part - (shown.length > 1 ? 1.5 : 0)).toFixed(2)} ${length.toFixed(2)}`,
      'stroke-dashoffset': (-offset).toFixed(2),
      transform: 'rotate(-90 60 60)',
    });
    arc.style.stroke = slice.color;
    svg.append(arc);
    offset += part;
  }
  const center = element('div', 'stat-donut-center');
  center.append(
    element('span', 'stat-donut-total', count(total)),
    element('span', 'stat-donut-unit', s.total),
  );
  figure.append(svg, center);
  const legend = element('ul', 'stat-donut-legend');
  for (const slice of keepZero ? slices : shown) {
    const share = `${whole.format((slice.value / total) * 100)} %`;
    const item = element('li');
    const swatch = element('span', 'stat-donut-swatch');
    swatch.style.background = slice.color;
    swatch.setAttribute('aria-hidden', 'true');
    const link = listLink(slice.label, slice.patch);
    link.className = 'stat-donut-name';
    link.setAttribute(
      'aria-label',
      s.sliceLabel(slice.label, slice.value, share),
    );
    item.append(
      swatch,
      link,
      element('span', 'stat-donut-value', count(slice.value)),
      element('span', 'stat-donut-share', share),
    );
    legend.append(item);
  }
  body.append(figure, legend);
  card.append(body);
  return card;
}

/** Reports by state group (open, in progress, resolved, closed). */
export function statusDonut(stats, visibleGroups, listLink) {
  const groups = SHOWN_GROUPS.filter((id) => visibleGroups.includes(id));
  return donutCard(
    {
      cls: 'stat-status',
      keepZero: true,
      title: s.statusTitle,
      sub: s.statusSub,
      slices: groups.map((id) => ({
        label: ui.groups[id],
        value: safe(stats.by_state_group?.[id]),
        color: GROUP_COLORS[id],
        patch: { state_group: id },
      })),
    },
    listLink,
  );
}

/** Reports by category, largest first. */
export function typesDonut(stats, listLink) {
  const rows = Array.isArray(stats.por_categoria)
    ? stats.por_categoria.map((row) => [row.category, row.total])
    : Object.entries(stats.by_category ?? {});
  const slices = rows
    .map(([category, total]) => ({ category, value: safe(total) }))
    .sort((a, b) => b.value - a.value)
    .map(({ category, value }, index) => ({
      label: categoryLabel(category),
      value,
      color: `var(--chart-${(index % 6) + 1})`,
      patch: { category },
    }));
  return donutCard(
    { cls: 'stat-types', title: s.typesTitle, sub: s.typesSub, slices },
    listLink,
  );
}

const weekDay = new Intl.DateTimeFormat(intlLocale, {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
/** "2026-W47" becomes the Monday it starts on ("16 nov"); anything else stays plain text. */
export const weekLabel = (week) => {
  const match = /^(\d{4})-W(\d{2})$/.exec(String(week));
  if (!match) return String(week);
  // 4 January is always in ISO week 1.
  const date = new Date(Date.UTC(Number(match[1]), 0, 4));
  date.setUTCDate(
    date.getUTCDate() -
      ((date.getUTCDay() + 6) % 7) +
      (Number(match[2]) - 1) * 7,
  );
  return weekDay.format(date);
};

/** Weekly received vs. resolved lines with totals on the right and a table for screen readers. */
export function trendCard(stats) {
  const card = element('article', 'stat-card stat-trend');
  const main = element('div', 'stat-trend-main');
  const head = element('div', 'stat-card-head');
  const titles = element('div');
  titles.append(
    element('h2', '', t.dash.weekly),
    element('p', 'stat-card-sub', s.trendSub),
  );
  const legend = element('div', 'stat-legend');
  for (const [name, cls] of [
    [t.dash.recibidos, 'received'],
    [t.dash.resueltos, 'resolved'],
  ]) {
    const item = element('span');
    const swatch = element('span', `stat-swatch stat-swatch--${cls}`);
    swatch.setAttribute('aria-hidden', 'true');
    item.append(swatch, document.createTextNode(name));
    legend.append(item);
  }
  head.append(titles, legend);
  main.append(head);
  const weeks = (Array.isArray(stats.weekly) ? stats.weekly : []).map((w) => ({
    week: w.week,
    recibidos: safe(w.recibidos),
    resueltos: safe(w.resueltos),
  }));
  if (weeks.length < 2) main.append(element('p', 'muted', t.dash.noWeeks));
  else {
    const W = 900;
    const H = 220;
    const left = 40;
    const right = 880;
    const top = 12;
    const bottom = 190;
    const max = Math.max(
      1,
      ...weeks.map((w) => Math.max(w.recibidos, w.resueltos)),
    );
    const step = Math.max(1, Math.ceil(max / 4));
    const ceiling = step * 4;
    const x = (i) => left + (i * (right - left)) / (weeks.length - 1);
    const y = (v) => bottom - (v / ceiling) * (bottom - top);
    const svg = svgNode('svg', {
      viewBox: `0 0 ${W} ${H}`,
      class: 'stat-trend-chart',
      'aria-hidden': 'true',
    });
    for (let i = 0; i <= 4; i++) {
      const value = step * i;
      svg.append(
        svgNode('line', {
          x1: left,
          x2: right,
          y1: y(value),
          y2: y(value),
          class: 'stat-grid',
        }),
      );
      const label = svgNode('text', {
        x: left - 10,
        y: y(value) + 4,
        'text-anchor': 'end',
        class: 'stat-axis',
      });
      label.textContent = formatNumber(value);
      svg.append(label);
    }
    const points = (key) =>
      weeks
        .map((w, i) => `${x(i).toFixed(1)},${y(w[key]).toFixed(1)}`)
        .join(' ');
    svg.append(
      svgNode('path', {
        d: `M${x(0)},${bottom} L${points('recibidos').replaceAll(' ', ' L')} L${x(weeks.length - 1)},${bottom} Z`,
        class: 'stat-area',
      }),
      svgNode('polyline', {
        points: points('recibidos'),
        class: 'stat-line stat-line--received',
      }),
      svgNode('polyline', {
        points: points('resueltos'),
        class: 'stat-line stat-line--resolved',
      }),
    );
    const every = Math.ceil(weeks.length / 10);
    weeks.forEach((w, i) => {
      if (i % every && i !== weeks.length - 1) return;
      const label = svgNode('text', {
        x: x(i),
        y: 214,
        // The last label would run past the right edge if it were centred.
        'text-anchor': i === weeks.length - 1 ? 'end' : 'middle',
        class: 'stat-axis',
      });
      label.textContent = weekLabel(w.week).slice(0, 12);
      svg.append(label);
    });
    main.append(svg);
  }
  // Text alternative with the exact weekly numbers.
  const table = element('table', 'weekly-table');
  table.append(element('caption', '', t.dash.weekly));
  const headRow = element('tr');
  for (const label of [t.dash.week, t.dash.recibidos, t.dash.resueltos]) {
    const th = element('th', '', label);
    th.scope = 'col';
    headRow.append(th);
  }
  const thead = element('thead');
  thead.append(headRow);
  const tbody = element('tbody');
  for (const w of weeks) {
    const row = element('tr');
    const th = element('th', '', weekLabel(w.week));
    th.scope = 'row';
    row.append(
      th,
      element('td', '', formatNumber(w.recibidos)),
      element('td', '', formatNumber(w.resueltos)),
    );
    tbody.append(row);
  }
  table.append(thead, tbody);
  const hidden = element('div', 'sr-only');
  hidden.append(table);
  main.append(hidden);
  const totals = element('div', 'stat-trend-totals');
  for (const [value, label, cls] of [
    [stats.recibidos, s.receivedInPeriod, 'received'],
    [stats.resueltos, s.resolvedInPeriod, 'resolved'],
  ]) {
    const item = element('div', 'stat-total');
    item.append(
      element(
        'span',
        `stat-total-value stat-total-value--${cls}`,
        count(value),
      ),
      element('span', 'stat-total-label', label),
    );
    totals.append(item);
  }
  card.append(main, totals);
  return card;
}

const bar = (cls, width) => {
  const node = element('span', cls);
  node.style.width = `${Math.max(0, Math.min(100, width)).toFixed(1)}%`;
  return node;
};

/** Typical repair time per category, in days, slowest first. */
export function repairCard(rows) {
  const { card } = cardShell('stat-repair', s.repairTitle, s.repairSub);
  const usable = (rows ?? []).filter(
    (row) => safe(row.n_resueltos) > 0 && finite(row.mediana_reparacion_horas),
  );
  if (!usable.length) {
    card.append(element('p', 'muted', s.noRepairs));
    return card;
  }
  usable.sort(
    (a, b) => b.mediana_reparacion_horas - a.mediana_reparacion_horas,
  );
  const max = Math.max(1, ...usable.map((row) => row.mediana_reparacion_horas));
  const list = element('ul', 'stat-rows');
  for (const row of usable) {
    const item = element('li', 'stat-row');
    const track = element('span', 'stat-track');
    track.setAttribute('aria-hidden', 'true');
    track.append(bar('stat-bar', (row.mediana_reparacion_horas / max) * 100));
    item.append(
      element('span', 'stat-row-label', categoryLabel(row.category)),
      track,
      element('span', 'stat-row-value', daysText(row.mediana_reparacion_horas)),
    );
    list.append(item);
  }
  card.append(list);
  return card;
}

/** Open reports by days without a resolution; more than 30 days is highlighted. */
export function agesCard(ages = {}) {
  const { card } = cardShell('stat-ages age-buckets', s.agesTitle, s.agesSub);
  const buckets = ['0-2', '3-7', '8-30', '>30'];
  const values = buckets.map((id) => safe(ages[id]));
  const max = Math.max(1, ...values);
  // All-zero buckets get a compact chart instead of a tall empty area.
  const chart = element(
    'ul',
    values.some(Boolean) ? 'stat-columns' : 'stat-columns stat-columns--empty',
  );
  buckets.forEach((id, index) => {
    const item = element('li', 'stat-column');
    const column = element(
      'span',
      `stat-column-bar${id === '>30' ? ' stat-column-bar--late' : ''}`,
    );
    column.style.height = `${Math.max(2, (values[index] / max) * 100).toFixed(1)}%`;
    column.setAttribute('aria-hidden', 'true');
    item.append(
      element('span', 'stat-column-value', formatNumber(values[index])),
      column,
      element('span', 'stat-column-label', s.ageLabels[id]),
    );
    chart.append(item);
  });
  card.append(chart);
  if (values[3] > 0)
    card.append(element('p', 'stat-alert', s.agesLate(values[3])));
  return card;
}
