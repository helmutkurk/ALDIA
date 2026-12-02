import { element } from './dom.js';
import { filterReports } from './state.js';
import { ui } from './i18n.js';

/** Filters a person chose; sort and the map area are not "filters" to clear. */
export function activeFilters(filters = {}) {
  return Object.entries(filters).filter(
    ([key, value]) => value && key !== 'bbox' && key !== 'sort',
  );
}

/**
 * A clear card over the map when the visible area has no reports, so the
 * empty state is not just a line in the list.
 * @param {HTMLElement} root the map region
 * @param {{onShowCity: () => void, onClearFilters: () => void}} actions
 */
export function createMapEmptyNotice(root, { onShowCity, onClearFilters }) {
  const notice = element('div', 'map-empty');
  notice.setAttribute('role', 'status');
  notice.hidden = true;
  const card = element('div', 'map-empty-card');
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('class', 'map-empty-icon');
  icon.setAttribute('aria-hidden', 'true');
  icon.setAttribute('focusable', 'false');
  icon.setAttribute('fill', 'currentColor');
  const path = document.createElementNS(icon.namespaceURI, 'path');
  // Material Icons "location_off" (Apache-2.0).
  path.setAttribute(
    'd',
    'M12 6.5c1.38 0 2.5 1.12 2.5 2.5 0 .74-.33 1.39-.83 1.85l3.63 3.63c.98-1.86 1.7-3.8 1.7-5.48 0-3.87-3.13-7-7-7-1.98 0-3.76.83-5.04 2.15l3.19 3.19c.46-.52 1.11-.84 1.85-.84zm4.37 9.6l-4.63-4.63-.11-.11L3.27 3 2 4.27l3.18 3.18C5.07 7.95 5 8.47 5 9c0 5.25 7 13 7 13s1.67-1.85 3.38-4.35L18.73 21 20 19.73l-3.63-3.63z',
  );
  icon.append(path);
  const title = element('p', 'map-empty-title', ui.mapEmpty.title);
  const help = element('p', 'map-empty-help', '');
  const actions = element('div', 'map-empty-actions');
  const clear = element('button', 'map-empty-primary', ui.mapEmpty.clear);
  clear.type = 'button';
  clear.addEventListener('click', () => onClearFilters());
  const city = element('button', 'map-empty-secondary', ui.mapEmpty.city);
  city.type = 'button';
  city.addEventListener('click', () => onShowCity());
  actions.append(clear, city);
  card.append(icon, title, help, actions);
  notice.append(card);
  root.append(notice);
  return {
    /** @param {{phase: string, reports: object[], filters: object}} state */
    render(state) {
      const empty =
        state.phase === 'success' &&
        filterReports(state.reports, state.filters).length === 0;
      notice.hidden = !empty;
      if (!empty) return;
      const filtered = activeFilters(state.filters).length > 0;
      help.textContent = filtered
        ? ui.mapEmpty.helpFiltered
        : ui.mapEmpty.helpArea;
      clear.hidden = !filtered;
      city.className = filtered ? 'map-empty-secondary' : 'map-empty-primary';
    },
    destroy() {
      notice.remove();
    },
  };
}
