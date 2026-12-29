import { element } from './dom.js';
import { demoText } from './demo-text.js';
import { createPhoto } from './photo.js';
import { categoryLabel } from './categories.js';
import { reportState, chipLabel, shownGroup } from './states.js';
import { formatDate, t } from './i18n.js';

/** Shared report details for the side card, popups and report page. All API fields remain text nodes.
 * @param {import('./api.js').Report} report
 */
export function createReportDetails(report, photoOptions = {}) {
  const details = element('article', 'report-details');
  const heading = element('h2', '', categoryLabel(report.category));
  heading.tabIndex = -1;
  const link = element('a', 'detail-link', t.viewReport);
  link.href = `#/reports/${report.id}`;
  const state = reportState(report);
  details.append(
    heading,
    element(
      'span',
      `state-chip state-chip--${shownGroup(state)}`,
      chipLabel(state),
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
  if (report.note)
    details.append(element('p', 'report-note', demoText(report.note)));
  // No per-check verifier report: the government only receives photos that passed
  // verification, so "Superada / No superada" lines would only add noise.
  return details;
}
