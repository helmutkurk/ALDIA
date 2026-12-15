import { element } from './dom.js';
import { formatDate, ui } from './i18n.js';
import { stateLabel } from './states.js';

const DAY = 86400000;
// Only municipal steps are history; verifier and moderation states never reach the portal.
const HIDDEN = new Set([
  'pendiente_verificacion',
  'rechazado_verificador',
  'oculto',
]);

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

/** Public history: received, then each municipal state change with its public note.
 * No staff names or internal notes (UI audit A9).
 * @param {import('./api.js').Report} report */
export function historyList(report) {
  const section = element('section', 'report-history');
  section.append(element('h2', '', ui.history));
  const list = element('ol', 'history-list');
  const step = (label, at, note) => {
    const item = element('li');
    const time = document.createElement('time');
    time.dateTime = at;
    time.textContent = formatDate(at);
    item.append(element('strong', '', label), time);
    if (note) item.append(element('p', 'history-note', note));
    list.append(item);
  };
  step(ui.historyReceived, report.verified_at ?? report.created_at);
  for (const event of report.events ?? []) {
    if (event.actor_role === 'system' || HIDDEN.has(event.to_state)) continue;
    step(stateLabel(event.to_state), event.at, event.public_note);
  }
  section.append(list);
  return section;
}
