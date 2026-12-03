import { element } from './dom.js';
import { createPhoto } from './photo.js';
import { categoryLabel } from './categories.js';
import { reportState, stateLabel, STATE_GROUPS } from './states.js';
import { formatDate, statusLabel, t } from './i18n.js';

/** @param {import('./api.js').Report} report */
export function statusBadge(report) {
  return element(
    'span',
    `status-badge status-badge--${report.status}`,
    statusLabel(report),
  );
}

/** Shared report details for the side card, popups and report page. All API fields remain text nodes.
 * @param {import('./api.js').Report} report
 */
export function createReportDetails(report, photoOptions = {}) {
  const details = element('article', 'report-details');
  const heading = element('h2', '', categoryLabel(report.category));
  heading.tabIndex = -1;
  const resolution = element(
    'span',
    `resolution-chip resolution-chip--${report.resolution}`,
    t.resolutions[report.resolution],
  );
  const link = element('a', 'detail-link', t.viewReport);
  link.textContent = 'Ver reporte e historial';
  link.href = `#/reports/${report.id}`;
  const state = reportState(report);
  details.append(
    heading,
    statusBadge(report),
    resolution,
    element(
      'span',
      `state-chip state-chip--${STATE_GROUPS[state]}`,
      stateLabel(state),
    ),
    link,
  );
  details.append(createPhoto(report, photoOptions));
  const date = element('p', 'captured-date', `${t.capturedAt}: `);
  const time = document.createElement('time');
  time.dateTime = report.captured_at;
  time.textContent = formatDate(report.captured_at);
  date.append(time);
  details.append(date);
  if (report.public_note)
    details.append(element('p', 'public-note', report.public_note));
  if (report.note) details.append(element('p', 'report-note', report.note));
  // No per-check verifier report: the government only receives photos that passed
  // verification, so "Superada / No superada" lines would only add noise.
  return details;
}
