import { element } from './dom.js';
import { formatDate, ui } from './i18n.js';

const DAY = 86400000;

/** "Vencido hace 3 días" or "Vence en 2 días" from `due_at` (UI audit A10). Null when the
 * report has no due date or the date is more than three days away.
 * @param {{due_at?: string|null}} report @param {number} [now] */
export function dueChip(report, now = Date.now()) {
  const due = Date.parse(report.due_at ?? '');
  if (!Number.isFinite(due)) return null;
  const left = due - now;
  if (left > 3 * DAY) return null;
  const late = left < 0;
  const days = Math.floor(Math.abs(left) / DAY);
  const text = late
    ? ui.dueLate(days)
    : days === 0
      ? ui.dueToday
      : ui.dueSoon(days);
  const chip = element(
    'span',
    `due-chip due-chip--${late ? 'late' : 'soon'}`,
    text,
  );
  chip.title = `${ui.dueAt}: ${formatDate(report.due_at)}`;
  return chip;
}

/** History shows one step only: when the report was received and verified (Isabel, 2026-12-26).
 * The API keeps every change. @param {import('./api.js').Report} report */
export function historyList(report) {
  const at = report.verified_at ?? report.created_at;
  const section = element('section', 'report-history');
  const list = element('ol', 'history-list');
  const item = element('li');
  const time = document.createElement('time');
  time.dateTime = at;
  time.textContent = formatDate(at);
  item.append(element('strong', '', ui.historyReceived), time);
  list.append(item);
  section.append(element('h2', '', ui.history), list);
  return section;
}
