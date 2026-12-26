import { formatNumber, formatCoordinate } from './locale.js';
import { element } from './dom.js';
import { createStaffActions } from './actions.js';
import { filtersHash } from './filters.js';
import { CATEGORIES, categoryIcon, categoryLabel } from './categories.js';
import { createPhoto } from './photo.js';
import { createReportDetails } from './report-details.js';
import { DEPARTMENTS } from './departments.js';
import { dueChip } from './report-extras.js';
import { ZONES, zoneById, zoneLabel } from './zones.js';
import {
  STATE_GROUPS,
  legalNextStates,
  reportState,
  stateLabel,
} from './states.js';
import { ui, t, staffError, formatDate, formatDay } from './i18n.js';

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

/** Triage tab that lists a state, or null when the report leaves triage. @param {string} state */
const tabFor = (state) =>
  ({
    nuevo: 'review',
    en_revision: 'in_review',
    programado: 'in_work',
    en_proceso: 'in_work',
  })[state] ?? null;
/** "Bache pasó a «Nuevo». Lo encuentras en la pestaña «Por revisar»." */
function movedMessage(report, state) {
  const tab = tabFor(state);
  return ui.queueMoved(
    categoryLabel(report.category),
    stateLabel(state),
    tab ? ui[tab] : null,
  );
}

/** Next step of the normal flow, when the role may take it. */
const NEXT_STEP = Object.freeze({
  nuevo: 'en_revision',
  en_revision: 'en_proceso',
  programado: 'en_proceso',
  en_proceso: 'resuelto',
});
function quickTarget(report, role) {
  const target = NEXT_STEP[reportState(report)];
  return legalNextStates(report, role).includes(target) ? target : null;
}

/** Tab, page and filters survive opening a report and coming back; kept per API client. */
const remembered = new WeakMap();
const NO_FILTERS = Object.freeze({
  q: '',
  category: '',
  department: '',
  zone: '',
  overdue: false,
});
/** Value of the department select that means "nobody yet"; not a department name. */
const UNASSIGNED = '-';

/** Paginated server queue laid out as a table (mockup "Triaje2"); each row reuses the exact
 * detail action rules: assignment inline, every other move under "Más".
 * @param {HTMLElement} root @param {{api: object, staff: object, filters?: object}} options
 */
export function createTriage(
  root,
  { api, staff, filters = {}, onChanged = () => {} },
) {
  const memory = remembered.get(api) ?? {};
  let tab = memory.tab ?? 'review';
  let offset = memory.offset ?? 0;
  let search = { ...NO_FILTERS, ...memory.search };
  /** Queue query for the current filters. */
  const query = () => ({
    q: search.q,
    category: search.category,
    ...(search.department === UNASSIGNED
      ? { unassigned: true }
      : { assignee: search.department }),
    bbox: zoneById(search.zone)?.bbox.join(','),
    overdue: search.overdue,
  });
  const filtered = () =>
    Object.values(search).some((value) => value !== '' && value !== false);
  let controller;
  let generation = 0;
  let actions = [];
  /** Rows selected for a bulk action (UI audit A7), by report id. */
  const selected = new Map();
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
  const toolbar = element('form', 'triage-toolbar');
  toolbar.setAttribute('role', 'search');
  toolbar.setAttribute('aria-label', ui.triageFilters);
  const setSearch = (patch) => {
    search = { ...search, ...patch };
    offset = 0;
    selected.clear();
    load();
  };
  const words = element('input', 'triage-search');
  words.type = 'search';
  words.maxLength = 100;
  words.placeholder = ui.triageSearch;
  words.setAttribute('aria-label', ui.triageSearch);
  let typing;
  const applyWords = () => {
    clearTimeout(typing);
    if (words.value.trim() !== search.q) setSearch({ q: words.value.trim() });
  };
  words.addEventListener('input', () => {
    clearTimeout(typing);
    typing = setTimeout(applyWords, 400);
  });
  toolbar.addEventListener('submit', (event) => {
    event.preventDefault();
    applyWords();
  });
  const choice = (key, label, options) => {
    const node = document.createElement('select');
    node.setAttribute('aria-label', label);
    for (const [value, text] of options) {
      const option = element('option', '', text);
      option.value = value;
      node.append(option);
    }
    node.addEventListener('change', () => setSearch({ [key]: node.value }));
    return node;
  };
  const inputs = {
    category: choice('category', t.category, [
      ['', t.allCategories],
      ...CATEGORIES.map(({ id, label }) => [id, label]),
    ]),
    department: choice('department', ui.assignTo, [
      ['', ui.allDepartments],
      [UNASSIGNED, ui.unassigned],
      ...DEPARTMENTS.map((name) => [name, name]),
    ]),
    zone: choice('zone', ui.zoneFilter, [
      ['', ui.allZones],
      ...ZONES.map(({ id }) => [id, zoneLabel(id, ui.zoneFilter)]).sort(
        (a, b) => a[1].localeCompare(b[1], 'es', { numeric: true }),
      ),
    ]),
  };
  const late = element('label', 'triage-late');
  const lateBox = element('input');
  lateBox.type = 'checkbox';
  lateBox.addEventListener('change', () =>
    setSearch({ overdue: lateBox.checked }),
  );
  late.append(lateBox, document.createTextNode(ui.onlyOverdue));
  const clearFilters = () => {
    clearTimeout(typing);
    words.value = '';
    setSearch(NO_FILTERS);
    words.focus();
  };
  const clear = element('button', 'triage-clear', ui.clearFilters);
  clear.type = 'button';
  clear.addEventListener('click', clearFilters);
  const refresh = element('button', 'triage-refresh', ui.refreshQueue);
  refresh.type = 'button';
  refresh.addEventListener('click', () => load());
  toolbar.append(
    words,
    inputs.category,
    inputs.department,
    inputs.zone,
    late,
    clear,
    refresh,
  );
  const renderToolbar = () => {
    if (document.activeElement !== words) words.value = search.q;
    for (const [key, node] of Object.entries(inputs)) node.value = search[key];
    lateBox.checked = search.overdue;
    clear.hidden = !filtered();
  };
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
  const showNotice = (text, report, undo) => {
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
    if (undo) {
      const back = element('button', 'triage-notice-undo', ui.undo);
      back.type = 'button';
      back.addEventListener('click', async () => {
        back.disabled = true;
        try {
          await undo();
          showNotice(ui.undone);
          onChanged();
          load();
        } catch (error) {
          showNotice(staffError(error), report);
        }
      });
      parts.push(back);
    }
    notice.replaceChildren(...parts, close);
    notice.hidden = false;
  };
  // Bulk bar: assign or move every selected report at once (UI audit A7).
  const bulk = element('div', 'triage-bulk');
  bulk.setAttribute('role', 'region');
  bulk.setAttribute('aria-label', ui.bulkTitle);
  bulk.hidden = true;
  const bulkCount = element('span', 'triage-bulk-count');
  bulkCount.setAttribute('aria-live', 'polite');
  const bulkAssign = document.createElement('select');
  bulkAssign.setAttribute('aria-label', ui.assignTo);
  for (const [value, label] of [
    ['', ui.bulkChooseDepartment],
    ...DEPARTMENTS.map((name) => [name, name]),
  ]) {
    const option = element('option', '', label);
    option.value = value;
    bulkAssign.append(option);
  }
  const bulkAssignButton = element('button', '', ui.assign);
  bulkAssignButton.type = 'button';
  const bulkReview = element('button', 'triage-bulk-review');
  bulkReview.type = 'button';
  const bulkClear = element('button', 'triage-bulk-clear', ui.bulkClear);
  bulkClear.type = 'button';
  bulk.append(bulkCount, bulkAssign, bulkAssignButton, bulkReview, bulkClear);
  const all = element('input');
  all.type = 'checkbox';
  all.setAttribute('aria-label', ui.selectAll);
  let shown = [];
  all.addEventListener('change', () => {
    for (const report of shown)
      if (all.checked) selected.set(report.id, report);
      else selected.delete(report.id);
    renderBulk();
  });
  const renderBulk = () => {
    bulk.hidden = selected.size === 0;
    bulkCount.textContent = ui.bulkSelected(selected.size);
    // Fixing is reported one by one, with a note for the citizen.
    bulkReview.hidden = tab === 'in_work';
    bulkReview.textContent =
      ui.nextStep[tab === 'review' ? 'en_revision' : 'en_proceso'];
    for (const box of root.querySelectorAll('.queue-select input'))
      box.checked = selected.has(box.value);
    const boxes = [...root.querySelectorAll('.queue-select input')];
    const picked = boxes.filter((box) => box.checked).length;
    all.checked = picked > 0 && picked === boxes.length;
    all.indeterminate = picked > 0 && picked < boxes.length;
  };
  /** Run one request per selected report, then report how many worked. */
  async function runBulk(perform, button) {
    const reports = [...selected.values()];
    if (!reports.length) return;
    button.disabled = true;
    let done = 0;
    for (const report of reports) {
      try {
        await perform(report);
        done++;
      } catch {
        // Counted below; the report stays selected so it can be retried.
        continue;
      }
      selected.delete(report.id);
    }
    button.disabled = false;
    showNotice(ui.bulkDone(done, reports.length - done));
    onChanged();
    load();
  }
  bulkAssignButton.addEventListener('click', () => {
    if (!bulkAssign.value) {
      bulkAssign.focus();
      return;
    }
    runBulk(
      (report) => api.assign(report.id, bulkAssign.value),
      bulkAssignButton,
    );
  });
  bulkReview.addEventListener('click', () =>
    runBulk(
      (report) =>
        api.transition(report.id, { to: NEXT_STEP[reportState(report)] }),
      bulkReview,
    ),
  );
  bulkClear.addEventListener('click', () => {
    selected.clear();
    renderBulk();
  });
  // Keyboard shortcuts for the queue; "?" shows them (UI audit A7).
  const help = element('details', 'triage-shortcuts');
  help.append(element('summary', '', ui.shortcutsTitle));
  const helpList = element('dl');
  for (const [key, text] of ui.shortcuts)
    helpList.append(element('dt', '', key), element('dd', '', text));
  help.append(helpList);
  const rowLinks = () => [...root.querySelectorAll('.queue-row .queue-title')];
  const onShortcut = (event) => {
    if (
      event.defaultPrevented ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey
    )
      return;
    const target = /** @type {HTMLElement} */ (event.target);
    if (target.closest('input, select, textarea, [contenteditable="true"]'))
      return;
    const links = rowLinks();
    const index = links.findIndex((link) =>
      link.closest('.queue-row')?.contains(document.activeElement),
    );
    const row = links[index]?.closest('.queue-row');
    const key = event.key.toLowerCase();
    if (key === 'j' || key === 'k') {
      if (!links.length) return;
      const next =
        index < 0
          ? 0
          : Math.min(
              links.length - 1,
              Math.max(0, index + (key === 'j' ? 1 : -1)),
            );
      links[next].focus();
    } else if (key === 'x' && row) {
      row.querySelector('.queue-select input')?.click();
    } else if (key === 'a' && row) {
      row.querySelector('.queue-assign select, .queue-assign input')?.focus();
    } else if (key === 'r' && row) {
      row.querySelector('.queue-quick')?.click();
    } else if (event.key === '?') {
      help.open = !help.open;
      if (help.open) help.querySelector('summary').focus();
    } else return;
    event.preventDefault();
  };
  root.addEventListener('keydown', onShortcut);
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
  /** @param {string} [to] state already chosen in the form, e.g. "resuelto" */
  async function openDetail(id, trigger = detailTrigger, to = '') {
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
      const next = controls.querySelector('[name="to"]');
      if (to && next && [...next.options].some(({ value }) => value === to)) {
        next.value = to;
        next.dispatchEvent(new window.Event('change'));
        controls.querySelector('[name="internal_note"]').focus();
      }
    } catch (error) {
      if (own !== detailController || error.name === 'AbortError') return;
      const alert = element('p', '', staffError(error));
      alert.setAttribute('role', 'alert');
      detail.replaceChildren(top, alert);
    }
  }
  // Only verified photos reach the government, so there is no "rejected by the verifier" queue.
  const TABS = ['review', 'in_review', 'in_work'];
  const counts = { review: null, in_review: null, in_work: null };
  const select = (id) => {
    if (id !== tab) selected.clear();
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
    const pick = element('label', 'queue-select');
    const box = element('input');
    box.type = 'checkbox';
    box.value = report.id;
    box.checked = selected.has(report.id);
    box.setAttribute(
      'aria-label',
      ui.bulkPick(
        categoryLabel(report.category),
        formatDate(report.created_at),
      ),
    );
    box.addEventListener('change', () => {
      if (box.checked) selected.set(report.id, report);
      else selected.delete(report.id);
      renderBulk();
    });
    pick.append(box);
    const link = element('a', 'queue-title');
    link.append(
      categoryIcon(report.category),
      document.createTextNode(categoryLabel(report.category)),
    );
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
    info.append(link);
    if (report.note) {
      const note = element('span', 'queue-note', report.note);
      note.title = report.note;
      info.append(note);
    }
    const meta = element('span', 'queue-meta');
    if (tab === 'in_work')
      meta.append(
        element(
          'span',
          `state-chip state-chip--${STATE_GROUPS[reportState(report)]}`,
          stateLabel(reportState(report)),
        ),
      );
    meta.append(element('span', '', formatDate(report.created_at)));
    info.append(meta);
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
    const due = dueChip(report);
    if (due) age.append(due);
    else if (report.due_at)
      age.prepend(
        element('p', 'queue-due', ui.dueOn(formatDay(report.due_at))),
      );
    const assignCell = element('div', 'queue-assign');
    const actionCell = element('div', 'queue-actions');
    const more = element('details', 'queue-more');
    more.append(element('summary', '', ui.queueMore));
    const controls = element('div', 'queue-more-panel');
    more.append(controls);
    const saved = (message = ui.queueSaved, moved = null, undo) => {
      showNotice(message, moved, undo);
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
      // "Asignar" appears once the value differs, so a quiet row has one main action.
      const field = assignment.querySelector('[name="assignee"]');
      const save = assignment.querySelector('[type="submit"]');
      const sync = () => {
        save.hidden = field.value.trim() === (report.assignee ?? '');
      };
      field.addEventListener('input', sync);
      field.addEventListener('change', sync);
      sync();
      assignCell.append(assignment);
    }
    const target = quickTarget(report, staff.getRole?.());
    if (target) {
      const quick = element('button', 'queue-quick', ui.nextStep[target]);
      quick.type = 'button';
      const quickStatus = element('span', 'sr-only');
      quickStatus.setAttribute('role', 'status');
      quick.addEventListener('click', async () => {
        // Only a supervisor can reopen a resolved report: open the form instead of closing at once.
        if (target === 'resuelto') {
          openDetail(report.id, quick, target);
          return;
        }
        quick.disabled = true;
        quick.textContent = ui.queueQuickBusy;
        try {
          await api.transition(report.id, { to: target }, { signal });
          saved(movedMessage(report, target), report, () =>
            api.transition(report.id, { to: reportState(report) }),
          );
        } catch (error) {
          if (error.name === 'AbortError') return;
          quick.disabled = false;
          quick.textContent = ui.nextStep[target];
          quickStatus.textContent = staffError(error);
          more.open = true;
          const status = controls.querySelector('[role="status"]');
          if (status) status.textContent = staffError(error);
        }
      });
      actionCell.append(quick, quickStatus);
    }
    actionCell.append(more);
    item.append(pick, photo, info, age, assignCell, actionCell);
    return item;
  }

  async function load() {
    controller?.abort();
    controller = new AbortController();
    const own = controller;
    const current = ++generation;
    actions.forEach((action) => action.destroy());
    actions = [];
    remembered.set(api, { tab, offset, search });
    // Keep the toolbar in place while it has focus: re-inserting it would drop the caret.
    if (toolbar.parentElement !== root)
      root.replaceChildren(head, toolbar, notice, bulk, body, help);
    renderTabs();
    renderToolbar();
    renderBulk();
    sub.textContent = ui.triageSubs[tab];
    content.setAttribute('aria-labelledby', `queue-${tab}`);
    toolbar.hidden = !(staff?.getRole?.() || staff?.getToken());
    if (toolbar.hidden) {
      remembered.delete(api);
      content.replaceChildren(element('p', 'triage-message', ui.staffNeeded));
      return;
    }
    content.replaceChildren(element('p', 'triage-message', t.loading));
    content.setAttribute('aria-busy', 'true');
    try {
      const pending = api.getQueue(
        tab,
        { ...query(), offset },
        { signal: own.signal },
      );
      // The other tab's badge count, without blocking this list.
      for (const other of TABS.filter((id) => id !== tab))
        api
          .getQueue(other, { ...query(), limit: 1 }, { signal: own.signal })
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
      // The last report of the last page moved on: step back instead of showing nothing.
      if (!page.items.length && offset > 0) {
        offset = Math.max(0, offset - PAGE);
        load();
        return;
      }
      shown = page.items;
      const columns = element('div', 'queue-columns');
      const allCell = element('label', 'queue-all');
      allCell.append(all, element('span', 'queue-all-text', ui.selectAll));
      columns.append(allCell);
      for (const name of ui.queueColumns) {
        const cell = element('span', '', name);
        cell.setAttribute('aria-hidden', 'true');
        columns.append(cell);
      }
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
      if (!page.items.length) {
        const empty = element('div', 'queue-empty');
        empty.append(
          element(
            'p',
            '',
            filtered() ? ui.queueEmptyFiltered : ui.queueEmpty[tab],
          ),
        );
        if (filtered()) {
          const reset = element('button', '', ui.clearFilters);
          reset.type = 'button';
          reset.addEventListener('click', clearFilters);
          empty.append(reset);
        }
        content.append(empty);
      }
      renderBulk();
      if (page.total <= PAGE) buttonsBox.hidden = true;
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
      clearTimeout(typing);
      document.removeEventListener('pointerdown', closeMore);
      root.removeEventListener('keydown', closeMore);
      root.removeEventListener('keydown', onShortcut);
      controller?.abort();
      detailController?.abort();
      detailActions?.destroy();
      actions.forEach((action) => action.destroy());
      root.replaceChildren();
      root.classList.remove('page--triage');
    },
  };
}
