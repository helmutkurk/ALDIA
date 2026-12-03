import { element } from './dom.js';
import { createReportDetails } from './report-details.js';
import { createStaffActions } from './actions.js';
import { filtersHash } from './filters.js';
import { ui, staffError, t } from './i18n.js';

/** @typedef {{report: import('./api-types.js').Report, id: string}|{error: unknown}} ClusterDetailResult */

/** @param {HTMLElement} side
 * @param {{api: ReturnType<import('./api.js').createApiClient>, staff: import('./api-types.js').StaffIdentity|null, getScope: () => import('./api-types.js').ReportQuery, onSaved: () => void}} options
 */
export function createSelection(side, { api, staff, getScope, onSaved }) {
  let controller, actions, returnFocus;
  const rememberFocus = () => {
    if (!side.contains(document.activeElement))
      returnFocus = document.activeElement;
  };
  const clear = () => {
    controller?.abort();
    actions?.destroy();
    side.replaceChildren();
  };
  const closeButton = () => {
    // Icon button top-right; the words stay as its accessible name and tooltip.
    const close = element('button', 'detail-close');
    close.type = 'button';
    close.setAttribute('aria-label', t.closePopup);
    close.title = t.closePopup;
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('aria-hidden', 'true');
    icon.setAttribute('focusable', 'false');
    icon.setAttribute('fill', 'currentColor');
    const path = document.createElementNS(icon.namespaceURI, 'path');
    // Material Icons "close" (Apache-2.0).
    path.setAttribute(
      'd',
      'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
    );
    icon.append(path);
    close.append(icon);
    close.addEventListener('click', () => {
      clear();
      if (returnFocus?.isConnected) returnFocus.focus();
    });
    return close;
  };
  async function showReport(id) {
    rememberFocus();
    controller?.abort();
    actions?.destroy();
    controller = new AbortController();
    const own = controller;
    side.replaceChildren(element('p', '', t.reportLoading));
    try {
      const report = await api.getReport(id, { signal: own.signal });
      if (own.signal.aborted) return;
      const close = closeButton();
      const details = createReportDetails(report, { api, signal: own.signal });
      details.querySelector('a.detail-link').href = filtersHash(
        `#/reports/${id}`,
        getScope(),
      );
      const controls = element('div');
      side.replaceChildren(close, details, controls);
      actions = createStaffActions(controls, {
        report,
        api,
        staff,
        onSaved: () => {
          showReport(id);
          onSaved();
        },
      });
      details.querySelector('h2').focus();
    } catch (error) {
      if (!own.signal.aborted) {
        const alert = element('p', 'error-message', staffError(error));
        alert.setAttribute('role', 'alert');
        const retry = element('button', 'retry-button', t.retry);
        retry.type = 'button';
        retry.addEventListener('click', () => showReport(id));
        side.replaceChildren(closeButton(), alert, retry);
      }
    }
  }
  /** @param {import('./api-types.js').Cluster} cluster */
  async function showCluster(cluster) {
    rememberFocus();
    controller?.abort();
    actions?.destroy();
    controller = new AbortController();
    const own = controller;
    const close = closeButton();
    side.replaceChildren(
      close,
      element('h2', '', ui.clusterReports(cluster.count)),
    );
    if (cluster.count > (cluster.ids?.length ?? 0))
      side.append(element('p', '', ui.clusterLimited));
    try {
      // Observe every rejection immediately, then render the successful prefix in
      // server order. Later failures never bypass an earlier pending report.
      const pending = (cluster.ids ?? []).map(
        /** @returns {Promise<ClusterDetailResult>} */
        async (id) => {
          try {
            return {
              report: await api.getReport(id, { signal: own.signal }),
              id,
            };
          } catch (error) {
            return { error };
          }
        },
      );
      for (const request of pending) {
        const result = await request;
        if (own.signal.aborted) return;
        if ('error' in result) throw result.error;
        const { report, id } = result;
        const details = createReportDetails(report, {
          api,
          signal: own.signal,
        });
        details.querySelector('a.detail-link').href = filtersHash(
          `#/reports/${id}`,
          getScope(),
        );
        side.append(details);
      }
    } catch (error) {
      if (!own.signal.aborted) side.append(element('p', '', staffError(error)));
    }
  }
  return {
    showReport,
    showCluster,
    clear,
  };
}
