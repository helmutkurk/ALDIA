import { element } from './dom.js';
import { demoText } from './demo-text.js';
import { formatDate, ui } from './i18n.js';
import { stateLabel } from './states.js';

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

/** Internal notes written by staff, newest first; null when there are none. The API sends them
 * only to signed-in staff, and only the staff controls show them. Automatic (system) notes are
 * left out. @param {import('./api.js').Report} report */
export function internalNotes(report) {
  const events = (report.events ?? [])
    .filter(
      (event) => event.actor_role !== 'system' && event.internal_note?.trim(),
    )
    .reverse();
  if (!events.length) return null;
  const section = element('section', 'internal-notes');
  const list = element('ul', 'history-list');
  for (const event of events) {
    const item = element('li');
    const time = document.createElement('time');
    time.dateTime = event.at;
    time.textContent = `${event.actor} · ${formatDate(event.at)}`;
    item.append(
      element('strong', '', stateLabel(event.to_state)),
      element('p', 'history-note', demoText(event.internal_note)),
      time,
    );
    list.append(item);
  }
  section.append(element('h3', '', ui.internalNotes), list);
  return section;
}
