import { locale } from './locale.js';
import { element } from './dom.js';
import { categoryIcon, categoryLabel } from './categories.js';
import { formatDate, t } from './i18n.js';
import { STATE_GROUPS, reportState, chipLabel } from './states.js';
import { createPhoto } from './photo.js';
import { dueChip } from './report-extras.js';

const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'always' });
/** Use elapsed days, hours or minutes; preserve the exact local date in the tooltip. */
export function relativeDate(value, now = Date.now()) {
  const elapsed = new Date(value).getTime() - now;
  if (!Number.isFinite(elapsed)) return t.unknownDate;
  for (const [unit, ms] of [
    ['day', 86400000],
    ['hour', 3600000],
    ['minute', 60000],
  ]) {
    if (Math.abs(elapsed) >= ms)
      return relative.format(Math.trunc(elapsed / ms), unit);
  }
  return t.justNow;
}

/** Only the row contents change: the parent retains its focused selection button. */
export function reportRow(report, { api, signal }) {
  const category = element('strong', 'report-category');
  category.append(
    categoryIcon(report.category),
    document.createTextNode(categoryLabel(report.category)),
  );
  const date = element('time', 'report-date', relativeDate(report.captured_at));
  date.dateTime = report.captured_at;
  date.title = formatDate(report.captured_at);
  const chips = element('span', 'row-chips');
  chips.append(
    element(
      'span',
      `state-chip state-chip--${STATE_GROUPS[reportState(report)]}`,
      chipLabel(reportState(report)),
    ),
  );
  const due = dueChip(report);
  if (due) chips.append(due);
  return [
    category,
    date,
    chips,
    element('span', 'report-snippet', report.note ?? report.public_note ?? ''),
    createPhoto(report, {
      api,
      signal,
      thumbnail: true,
      quiet: true,
      className: 'row-thumbnail',
    }),
  ];
}
