import { formatNumber, formatCoordinate } from './locale.js';
import { element } from './dom.js';
import { createStaffActions } from './actions.js';
import { filtersHash } from './filters.js';
import { categoryLabel } from './categories.js';
import { createPhoto } from './photo.js';
import { createReportDetails } from './report-details.js';
import {
  legalNextStates,
  noteRequirement,
  reportState,
  stateLabel,
} from './states.js';
import { ui, t, staffError, formatDate } from './i18n.js';

const PAGE = 25;

/** Age badge level: over three days is late, over one day needs attention. */
const ageLevel = (hours) =>
  !Number.isFinite(hours)
    ? 'none'
    : hours >= 72
      ? 'late'
      : hours >= 24
        ? 'warn'
        : 'ok';

/** Verifier verdict shown in the "Verificación" column (dot is decorative). */
function verdict(report) {
  const id =
    report.status === 'verified'
      ? 'verified'
      : report.status === 'rejected'
        ? 'rejected'
        : 'pending';
  const cell = element('span', `queue-verdict queue-verdict--${id}`);
  const dot = element('span', 'queue-dot');
  dot.setAttribute('aria-hidden', 'true');
  cell.append(dot, document.createTextNode(ui.queueVerdict[id]));
  return cell;
}

/** Triage tab that lists a state, or null when the report leaves triage. @param {string} state */
const tabFor = (state) =>
  state === 'nuevo' ? 'review' : state === 'en_revision' ? 'in_review' : null;
/** "Bache pasó a «Nuevo». Lo encuentras en la pestaña «Por revisar»." */
function movedMessage(report, state) {
  const tab = tabFor(state);
  return ui.queueMoved(
    categoryLabel(report.category),
    stateLabel(state),
    tab ? ui[tab] : null,
  );
}

/** First legal move that needs no note; "Pasar a revisión" when the report is new. */
function quickTarget(report, role) {
  const from = reportState(report);
  const targets = legalNextStates(report, role).filter(
    (to) => to !== 'duplicado' && !noteRequirement(from, to),
  );
  return targets.includes('en_revision') ? 'en_revision' : null;
}

/** Paginated server queue laid out as a table (mockup "Triaje2"); each row reuses the exact
 * detail action rules: assignment inline, every other move under "Más".
 * @param {HTMLElement} root @param {{api: object, staff: object, filters?: object}} options
 */
export function createTriage(
  root,
  { api, staff, filters = {}, onChanged = () => {} },
) {
  let tab = 'review';
  let offset = 0;
  let controller;
  let generation = 0;
  let actions = [];
  root.classList.add('page--triage');
  const head = element('header', 'triage-head');
  const titles = element('div', 'triage-titles');
  const heading = element('h1', '', ui.navTriage);
  heading.tabIndex = -1;
  const sub = element('p', 'triage-sub', ui.triageSub);
  titles.append(heading, sub);
  const tabs = element('div', 'queue-tabs');
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', ui.triage);
  head.append(titles, tabs);
  const body = element('div', 'triage-body');
  const content = element('section', 'triage-card');
  content.id = 'queue-content';
  content.setAttribute('role', 'tabpanel');
  // "Más" panels behave like popovers: a click elsewhere or Escape closes them.
  const closeMore = (event) => {
    for (const more of root.querySelectorAll('.queue-more[open]')) {
      if (event.type === 'keydown') {
        if (event.key !== 'Escape' || !more.contains(event.target)) continue;
        more.open = false;
        more.querySelector('summary').focus();
      } else if (!more.contains(/** @type {Node} */ (event.target)))
        more.open = false;
    }
  };
  document.addEventListener('pointerdown', closeMore);
  root.addEventListener('keydown', closeMore);
  // Visible confirmation after a move: the row leaves this queue, so say where it went.
  const notice = element('div', 'triage-notice');
  notice.setAttribute('role', 'status');
  notice.hidden = true;
  const showNotice = (text, report) => {
    const close = element('button', 'triage-notice-close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', ui.closeNotice);
    close.addEventListener('click', () => {
      notice.hidden = true;
      notice.replaceChildren();
    });
    const parts = [element('span', '', text)];
    if (report) {
      const open = element('a', 'triage-notice-link', ui.openReport);
      open.href = filtersHash(`#/reports/${report.id}`, filters);
      parts.push(open);
    }
    notice.replaceChildren(...parts, close);
    notice.hidden = false;
  };
  // "Por revisar" = new and unassigned; "En revisión" = already moved with "Pasar a revisión".
  // Full report beside the queue: photo, note, data, state change and assignment.
  const detail = element('aside', 'triage-detail');
  detail.id = 'triage-detail';
  detail.setAttribute('aria-label', ui.reportDetail);
  detail.hidden = true;
  body.append(content, detail);
  let detailActions = null;
  let detailController = null;
  let detailId = null;
  let detailTrigger = null;
  const closeDetail = () => {
    detailController?.abort();
    detailActions?.destroy();
    detailActions = null;
    detailId = null;
    detail.hidden = true;
    detail.replaceChildren();
    for (const row of root.querySelectorAll('.queue-row[aria-current]'))
      row.removeAttribute('aria-current');
    if (detailTrigger?.isConnected) detailTrigger.focus();
    detailTrigger = null;
  };
  detail.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || event.target.closest('.queue-more, select'))
      return;
    event.preventDefault();
    closeDetail();
  });
  const markCurrent = () => {
    for (const row of root.querySelectorAll('.queue-row'))
      if (row.dataset.id === detailId) row.setAttribute('aria-current', 'true');
      else row.removeAttribute('aria-current');
  };
  async function openDetail(id, trigger = detailTrigger) {
    detailController?.abort();
    detailController = new AbortController();
    const own = detailController;
    detailActions?.destroy();
    detailActions = null;
    detailId = id;
    detailTrigger = trigger;
    markCurrent();
    const close = element('button', 'detail-close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', ui.closeDetail);
    close.title = ui.closeDetail;
    close.addEventListener('click', closeDetail);
    const top = element('div', 'triage-detail-head');
    const title = element('h2', '', ui.reportDetail);
    title.tabIndex = -1;
    top.append(title, close);
    detail.replaceChildren(top, element('p', 'triage-message', t.loading));
    detail.hidden = false;
    title.focus();
    try {
      const report = await api.getReport(id, { signal: own.signal });
      if (own !== detailController) return;
      const details = createReportDetails(report, { api, signal: own.signal });
      details.querySelector('.detail-link')?.remove();
      const metadata = element('dl', 'report-metadata');
      for (const [label, value] of [
        [ui.created, formatDate(report.created_at)],
        [
          ui.verified,
          report.verified_at ? formatDate(report.verified_at) : t.unknownDate,
        ],
        [ui.assignTo, report.assignee ?? ui.unassigned],
        [
          ui.coordinates,
          `${formatCoordinate(report.latitude)}, ${formatCoordinate(report.longitude)}`,
        ],
      ])
        metadata.append(element('dt', '', label), element('dd', '', value));
      const full = element('a', 'triage-detail-full', ui.openFullPage);
      full.href = filtersHash(`#/reports/${report.id}`, filters);
      const controls = element('section', 'staff-actions');
      detailActions = createStaffActions(controls, {
        report,
        api,
        staff,
        onSaved: (updated) => {
          // A state change says which tab the report is in now; an assignment just saves.
          showNotice(
            updated?.state && updated.state !== report.state
              ? movedMessage(report, updated.state)
              : ui.queueSaved,
            report,
          );
          onChanged();
          load();
          openDetail(report.id);
        },
      });
      detail.replaceChildren(top, details, metadata, full, controls);
    } catch (error) {
      if (own !== detailController || error.name === 'AbortError') return;
      const alert = element('p', '', staffError(error));
      alert.setAttribute('role', 'alert');
      detail.replaceChildren(top, alert);
    }
  }
  // Only verified photos reach the government, so there is no "rejected by the verifier" queue.
  const TABS = ['review', 'in_review'];
  const counts = { review: null, in_review: null };
  const select = (id) => {
    tab = id;
    offset = 0;
    load();
  };
  const buttons = TABS.map((id) => {
    const button = element('button');
    button.type = 'button';
    button.id = `queue-${id}`;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', content.id);
    button.addEventListener('click', () => select(id));
    tabs.append(button);
    return button;
  });
  // ARIA tabs: arrow keys, Home and End move between tabs.
  tabs.addEventListener('keydown', (event) => {
    const index = TABS.indexOf(tab);
    const next =
      event.key === 'ArrowRight'
        ? (index + 1) % TABS.length
        : event.key === 'ArrowLeft'
          ? (index - 1 + TABS.length) % TABS.length
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? TABS.length - 1
              : -1;
    if (next < 0) return;
    event.preventDefault();
    select(TABS[next]);
    buttons[next].focus();
  });
  const renderTabs = () =>
    buttons.forEach((button, index) => {
      const id = TABS[index];
      const count = element('span', 'queue-tab-count');
      if (Number.isSafeInteger(counts[id]))
        count.textContent = formatNumber(counts[id]);
      button.replaceChildren(document.createTextNode(ui[id]), count);
      const selected = id === tab;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
    });

  function row(report, signal, reload) {
    const item = element('li', 'queue-row');
    const photo = createPhoto(report, {
      api,
      signal,
      thumbnail: true,
      quiet: true,
      className: 'queue-photo',
    });
    const info = element('div', 'queue-summary');
    item.dataset.id = report.id;
    const link = element('a', 'queue-title', categoryLabel(report.category));
    link.href = filtersHash(`#/reports/${report.id}`, filters);
    link.setAttribute('aria-controls', detail.id);
    // A plain click opens the report beside the queue; Ctrl/Cmd-click still opens the page.
    link.addEventListener('click', (event) => {
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey
      )
        return;
      event.preventDefault();
      openDetail(report.id, link);
    });
    const meta = element(
      'span',
      'queue-meta',
      report.note
        ? `${formatDate(report.created_at)} · ${report.note}`
        : formatDate(report.created_at),
    );
    info.append(link, meta);
    const age = element('div', 'queue-age');
    age.append(
      element(
        'p',
        `age-badge age-badge--${ageLevel(report.age_hours)}`,
        Number.isFinite(report.age_hours)
          ? ui.age(report.age_hours)
          : t.unknownDate,
      ),
    );
    const assignCell = element('div', 'queue-assign');
    const actionCell = element('div', 'queue-actions');
    const more = element('details', 'queue-more');
    more.append(element('summary', '', ui.queueMore));
    const controls = element('div', 'queue-more-panel');
    more.append(controls);
    const saved = (message = ui.queueSaved, moved = null) => {
      showNotice(message, moved);
      onChanged();
      reload();
    };
    actions.push(
      createStaffActions(controls, {
        report,
        api,
        staff,
        onSaved: (updated) =>
          saved(
            updated?.state && updated.state !== report.state
              ? movedMessage(report, updated.state)
              : ui.queueSaved,
            report,
          ),
      }),
    );
    // Assignment sits in its own column; the status line stays with the other controls.
    const assignment = controls.querySelector('.assignment-form');
    if (assignment) {
      const input = assignment.querySelector('input');
      if (input && !input.placeholder) input.placeholder = ui.assignTo;
      assignCell.append(assignment);
    }
    const target = quickTarget(report, staff.getRole?.());
    if (target) {
      const quick = element('button', 'queue-quick', ui.queueQuick);
      quick.type = 'button';
      const quickStatus = element('span', 'sr-only');
      quickStatus.setAttribute('role', 'status');
      quick.addEventListener('click', async () => {
        quick.disabled = true;
        quick.textContent = ui.queueQuickBusy;
        try {
          await api.transition(report.id, { to: target }, { signal });
          saved(movedMessage(report, target), report);
        } catch (error) {
          if (error.name === 'AbortError') return;
          quick.disabled = false;
          quick.textContent = ui.queueQuick;
          quickStatus.textContent = staffError(error);
          more.open = true;
          const status = controls.querySelector('[role="status"]');
          if (status) status.textContent = staffError(error);
        }
      });
      actionCell.append(quick, quickStatus);
    }
    actionCell.append(more);
    item.append(photo, info, age, verdict(report), assignCell, actionCell);
    return item;
  }

  async function load() {
    controller?.abort();
    controller = new AbortController();
    const own = controller;
    const current = ++generation;
    actions.forEach((action) => action.destroy());
    actions = [];
    root.replaceChildren(head, notice, body);
    renderTabs();
    sub.textContent = tab === 'in_review' ? ui.triageSubInReview : ui.triageSub;
    content.setAttribute('aria-labelledby', `queue-${tab}`);
    if (!(staff?.getRole?.() || staff?.getToken())) {
      content.replaceChildren(element('p', 'triage-message', ui.staffNeeded));
      return;
    }
    content.replaceChildren(element('p', 'triage-message', t.loading));
    content.setAttribute('aria-busy', 'true');
    try {
      const pending = api.getQueue(tab, { offset }, { signal: own.signal });
      // The other tab's badge count, without blocking this list.
      for (const other of TABS.filter((id) => id !== tab))
        api
          .getQueue(other, {}, { signal: own.signal })
          .then((otherPage) => {
            if (current !== generation) return;
            counts[other] = otherPage.total;
            renderTabs();
          })
          .catch(() => {});
      const page = await pending;
      if (current !== generation) return;
      counts[tab] = page.total;
      renderTabs();
      const columns = element('div', 'queue-columns');
      columns.setAttribute('aria-hidden', 'true');
      for (const name of ui.queueColumns)
        columns.append(element('span', '', name));
      const list = element('ul', 'queue-list');
      for (const report of page.items)
        list.append(row(report, own.signal, load));
      window.queueMicrotask(markCurrent);
      const previous = element('button', '', ui.previous);
      previous.type = 'button';
      previous.disabled = offset === 0;
      previous.addEventListener('click', () => {
        offset -= PAGE;
        load();
      });
      const next = element('button', '', ui.next);
      next.type = 'button';
      next.disabled = offset + PAGE >= page.total;
      next.addEventListener('click', () => {
        offset += PAGE;
        load();
      });
      const pager = element('div', 'queue-pager');
      const range = page.items.length
        ? ui.range(offset + 1, offset + page.items.length, page.total)
        : t.count(0, page.total);
      const buttonsBox = element('span', 'queue-pager-buttons');
      buttonsBox.append(previous, next);
      pager.append(element('span', '', range), buttonsBox);
      content.replaceChildren(
        ...(page.items.length ? [columns, list] : [list]),
      );
      if (!page.items.length)
        content.append(
          element(
            'p',
            'queue-empty',
            tab === 'in_review' ? ui.queueEmptyInReview : ui.queueEmptyReview,
          ),
        );
      content.append(pager);
    } catch (error) {
      if (current !== generation || error.name === 'AbortError') return;
      const alert = element('p', '', staffError(error));
      alert.setAttribute('role', 'alert');
      const retry = element('button', '', t.retry);
      retry.type = 'button';
      retry.addEventListener('click', load);
      content.replaceChildren(
        element('p', 'triage-message', ui.queueError),
        alert,
        retry,
      );
    } finally {
      if (current === generation) content.setAttribute('aria-busy', 'false');
    }
  }
  load();
  return {
    destroy() {
      generation++;
      document.removeEventListener('pointerdown', closeMore);
      root.removeEventListener('keydown', closeMore);
      controller?.abort();
      detailController?.abort();
      detailActions?.destroy();
      actions.forEach((action) => action.destroy());
      root.replaceChildren();
      root.classList.remove('page--triage');
    },
  };
}
