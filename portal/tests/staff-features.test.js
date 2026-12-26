import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { createApiClient } from '../src/api.js';
import { createStaffSession, createStaffPanel } from '../src/staff.js';
import { createStaffActions } from '../src/actions.js';
import { createTriage } from '../src/triage.js';
import { filtersHash, parseFilters } from '../src/filters.js';
import {
  STATES,
  STATE_GROUPS,
  TRANSITIONS,
  SHOWN_STATES,
  legalNextStates,
  noteRequirement,
  previousState,
  reportState,
} from '../src/states.js';
import { ui } from '../src/i18n.js';
import { report as baseReport } from './fixtures.js';
const report = (overrides = {}) =>
  baseReport({
    ...(overrides.state ? { state_group: STATE_GROUPS[overrides.state] } : {}),
    ...overrides,
  });

const cleanups = [];
const token = 'synthetic-staff-token-for-unit-tests-only';
const flush = async () => {
  for (let i = 0; i < 16; i++) await Promise.resolve();
};
const mount = () => {
  const root = document.createElement('section');
  document.body.append(root);
  return root;
};
const submit = (form) =>
  form.dispatchEvent(
    new window.Event('submit', { bubbles: true, cancelable: true }),
  );
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
function session(role = 'operator') {
  const staff = createStaffSession();
  cleanups.push(() => staff.destroy());
  staff.setToken(token, role);
  return staff;
}
function controls(root, options) {
  const action = createStaffActions(root, options);
  cleanups.push(() => action.destroy());
  return action;
}

afterEach(() => {
  cleanups
    .splice(0)
    .reverse()
    .forEach((cleanup) => cleanup());
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('binding municipal state machine', () => {
  it('matches all 11 states and groups in the contract', () => {
    const contract = readFileSync('../documentation/api-contract.md', 'utf8');
    const table = [
      ...contract.matchAll(/^\| `([a-z_]+)` \| `([a-z_]+)` \|/gm),
    ].map((match) => [match[1], match[2]]);
    expect(Object.entries(STATE_GROUPS)).toEqual(table);
    expect(STATES).toHaveLength(11);
  });
  it('exposes exactly the documented edges, backward active moves and supervisor moderation', () => {
    const expected = {
      pendiente_verificacion: [],
      rechazado_verificador: ['nuevo'],
      nuevo: ['en_revision'],
      en_revision: [
        'nuevo',
        'programado',
        'en_proceso',
        'no_procede',
        'fuera_de_competencia',
        'duplicado',
      ],
      programado: ['nuevo', 'en_revision', 'en_proceso', 'no_procede'],
      en_proceso: ['nuevo', 'en_revision', 'programado', 'resuelto'],
      resuelto: ['en_revision'],
      no_procede: ['en_revision'],
      fuera_de_competencia: ['en_revision'],
      duplicado: ['en_revision'],
      oculto: [],
    };
    // The menu offers only Nuevo, En revisión, En proceso, Resuelto, No procede and
    // Duplicado (Isabel, 2026-12-03); the API edges stay as documented.
    const offered = new Set(SHOWN_STATES);
    for (const [state, targets] of Object.entries(expected)) {
      expect(TRANSITIONS[state]).toEqual(
        state === 'oculto' ? targets : [...targets, 'oculto'],
      );
      expect(legalNextStates({ state }, null)).toEqual([]);
      expect(legalNextStates({ state }, 'supervisor')).toEqual(
        targets.filter((target) => offered.has(target)),
      );
    }
    expect(legalNextStates({ state: 'en_revision' }, 'operator')).toEqual([
      'nuevo',
      'en_proceso',
      'no_procede',
      'duplicado',
    ]);
    expect(legalNextStates({ state: 'nuevo' }, 'operator')).toEqual([
      'en_revision',
    ]);
    expect(
      legalNextStates({ state: 'rechazado_verificador' }, 'operator'),
    ).toEqual([]);
    expect(legalNextStates({ state: 'resuelto' }, 'operator')).toEqual([]);
    expect(legalNextStates({ state: 'duplicado' }, 'operator')).toEqual([]);
  });
  it('restores only the previous hidden state and requires notes at exact contract edges', () => {
    const hidden = {
      state: 'oculto',
      events: [
        { from_state: 'nuevo', to_state: 'oculto' },
        { from_state: 'oculto', to_state: 'nuevo' },
        { from_state: 'en_proceso', to_state: 'oculto' },
      ],
    };
    expect(previousState(hidden)).toBe('en_proceso');
    expect(legalNextStates(hidden, 'supervisor')).toEqual(['en_proceso']);
    expect(legalNextStates(hidden, 'operator')).toEqual([]);
    expect(noteRequirement('rechazado_verificador', 'nuevo')).toBe('internal');
    for (const [from, to] of [
      ['en_revision', 'no_procede'],
      ['programado', 'no_procede'],
      ['en_revision', 'fuera_de_competencia'],
      ['nuevo', 'en_proceso'],
      ['en_revision', 'resuelto'],
      ['duplicado', 'en_revision'],
      ['no_procede', 'en_revision'],
      ['fuera_de_competencia', 'en_revision'],
    ])
      expect(noteRequirement(from, to)).toBe('either');
    for (const [from, to] of [
      ['en_revision', 'duplicado'],
      ['en_revision', 'en_proceso'], // "Programado" is no longer a step in between
      ['nuevo', 'en_revision'],
      ['en_proceso', 'resuelto'],
      ['programado', 'nuevo'],
    ])
      expect(noteRequirement(from, to)).toBeNull();
    expect(reportState(report())).toBe('nuevo');
    expect(reportState(report({ status: 'pending', verification: null }))).toBe(
      'pendiente_verificacion',
    );
  });
});

describe('memory-only staff mode', () => {
  it('never writes storage or navigation, clears on pagehide and a fresh session starts public', () => {
    const persist = vi.spyOn(window.Storage.prototype, 'setItem');
    const originalHash = window.location.hash;
    const staff = session();
    expect(staff.getToken()).toBe(token);
    expect(staff.getRole()).toBe('operator');
    const fresh = createStaffSession();
    cleanups.push(() => fresh.destroy());
    expect(fresh.getToken()).toBe('');
    expect(fresh.getRole()).toBeNull();
    window.dispatchEvent(new window.Event('pagehide'));
    expect(staff.getToken()).toBe('');
    expect(staff.getRole()).toBeNull();
    expect(persist).not.toHaveBeenCalled();
    expect(window.location.hash).toBe(originalHash);
  });
  it('uses an explicitly enabled development panel, rejects short tokens and removes the input value after activation', async () => {
    const staff = createStaffSession();
    cleanups.push(() => staff.destroy());
    const root = mount();
    const panel = createStaffPanel(root, staff, {
      getAuthConfig: async () => ({ enabled: true, dev_tokens: true }),
      getMe: async () => {
        throw { status: 401 };
      },
    });
    cleanups.push(() => panel.destroy());
    await panel.ready;
    const input = root.querySelector('#staff-token');
    expect(input.type).toBe('password');
    expect(input.autocomplete).toBe('off');
    input.value = 'too-short';
    submit(root.querySelector('.dev-token-form'));
    expect(staff.getToken()).toBe('');
    expect(root.textContent).toContain(ui.tokenLength);
    input.value = token;
    submit(root.querySelector('.dev-token-form'));
    expect(staff.getToken()).toBe(token);
    expect(input.value).toBe('');
    expect(root.querySelector('form').hidden).toBe(true);
    expect(root.textContent).not.toContain(token);
    root.querySelector('.logout-button').click();
    expect(staff.getToken()).toBe('');
  });
  it('sends staff credentials only as a header and removes it from subsequent public fetches', async () => {
    vi.useFakeTimers();
    const staff = session();
    const fetchImpl = vi.fn(async () =>
      json({ items: [], total: 0, limit: 25, offset: 0 }),
    );
    const api = createApiClient({ staff, fetchImpl });
    await api.getReports({});
    expect(fetchImpl.mock.calls[0][1].headers['X-Staff-Token']).toBe(token);
    expect(fetchImpl.mock.calls[0][0]).not.toContain(token);
    expect(fetchImpl.mock.calls[0][1].cache).toBe('no-store');
    staff.clear();
    await api.getReports({});
    expect(fetchImpl.mock.calls[1][1].headers).not.toHaveProperty(
      'X-Staff-Token',
    );
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('transition and assignment forms with mocked fetch', () => {
  it('renders no staff controls for public viewers and only legal options for operators', () => {
    const root = mount();
    controls(root, {
      report: report({ state: 'nuevo' }),
      api: {},
      staff: { getToken: () => '' },
    });
    expect(root.querySelector('form')).toBeNull();
    controls(root, {
      report: report({ state: 'nuevo' }),
      api: {},
      staff: session(),
    });
    expect(
      [...root.querySelector('[name="to"]').options].map(
        (option) => option.value,
      ),
    ).toEqual(['', 'en_revision']); // '' = disabled "Elige el nuevo estado"
    expect(root.querySelector('[name="to"]').value).toBe('');
    expect(root.querySelector('.current-state').textContent).toBe(
      'Estado actual: Nuevo',
    );
    submit(root.querySelector('.transition-form'));
    expect(root.textContent).toContain(ui.chooseStateFirst);
  });
  it('blocks closing and forward skips without a reason, then sends the public note literally', async () => {
    vi.useFakeTimers();
    const staff = session();
    const root = mount();
    const fetchImpl = vi.fn(async () => json(report({ state: 'no_procede' })));
    const api = createApiClient({ staff, fetchImpl });
    const saved = vi.fn();
    controls(root, {
      report: report({ state: 'en_revision' }),
      api,
      staff,
      onSaved: saved,
    });
    const form = root.querySelector('.transition-form');
    const next = form.querySelector('select');
    for (const target of ['no_procede']) {
      next.value = target;
      next.dispatchEvent(new window.Event('change'));
      submit(form);
      expect(root.textContent).toContain(ui.reasonRequired);
    }
    expect(fetchImpl).not.toHaveBeenCalled();
    next.value = 'no_procede';
    const hostile = '<img src=x onerror=alert(1)>';
    form.querySelector('[name="internal_note"]').value = hostile;
    submit(form);
    await flush();
    expect(new URL(fetchImpl.mock.calls[0][0]).pathname).toMatch(
      /\/transition$/,
    );
    expect(fetchImpl.mock.calls[0][1].method).toBe('POST');
    expect(JSON.parse(fetchImpl.mock.calls[0][1].body)).toEqual({
      to: 'no_procede',
      internal_note: hostile,
    });
    expect(saved).toHaveBeenCalledTimes(1);
    expect(root.querySelector('img')).toBeNull();
  });
  it('shows internal notes to staff only, newest first, as plain text', () => {
    const event = (internal_note, actor_role = 'operator') => ({
      at: '2026-12-20T10:00:00Z',
      actor: 'ana',
      actor_role,
      from_state: 'nuevo',
      to_state: 'en_revision',
      public_note: null,
      internal_note,
    });
    const data = report({
      events: [
        event('nota automática', 'system'),
        event('Primera nota'),
        event(null),
        event('<b>Segunda</b>'),
      ],
    });
    const root = mount();
    controls(root, { report: data, api: {}, staff: session() });
    expect(
      [...root.querySelectorAll('.internal-notes .history-note')].map(
        (note) => note.textContent,
      ),
    ).toEqual(['<b>Segunda</b>', 'Primera nota']);
    expect(root.querySelector('.internal-notes').textContent).toContain('ana');
    const visitor = mount();
    controls(visitor, {
      report: data,
      api: {},
      staff: { getToken: () => null, getRole: () => null },
    });
    expect(visitor.childElementCount).toBe(0);
  });
  it('requires an internal note for supervisor verifier override and offers no public note', async () => {
    const staff = session('supervisor');
    const root = mount();
    const fetchImpl = vi.fn(async () => json(report({ state: 'nuevo' })));
    const api = createApiClient({ staff, fetchImpl });
    controls(root, {
      report: report({ state: 'rechazado_verificador' }),
      api,
      staff,
    });
    const form = root.querySelector('.transition-form');
    form.querySelector('[name="to"]').value = 'nuevo';
    expect(form.querySelector('[name="public_note"]')).toBeNull();
    submit(form);
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(root.textContent).toContain(ui.internalRequired);
    form.querySelector('[name="internal_note"]').value =
      'Comprobación manual de la foto';
    submit(form);
    await flush();
    expect(JSON.parse(fetchImpl.mock.calls[0][1].body).internal_note).toBe(
      'Comprobación manual de la foto',
    );
  });
  it('validates duplicate master UUID and supports clearing assignment to null', async () => {
    const staff = session();
    const root = mount();
    const fetchImpl = vi.fn(async () => json(report({ state: 'duplicado' })));
    const api = createApiClient({ staff, fetchImpl });
    controls(root, { report: report({ state: 'en_revision' }), api, staff });
    const form = root.querySelector('.transition-form');
    const next = form.querySelector('[name="to"]');
    next.value = 'duplicado';
    next.dispatchEvent(new window.Event('change'));
    const master = form.querySelector('[name="duplicate_of"]');
    for (const id of ['invalid', report().id]) {
      master.value = id;
      submit(form);
    }
    expect(fetchImpl).not.toHaveBeenCalled();
    const id = '22345678-1234-4234-8234-123456789abc';
    master.value = id;
    submit(form);
    await flush();
    expect(JSON.parse(fetchImpl.mock.calls[0][1].body)).toEqual({
      to: 'duplicado',
      duplicate_of: id,
    });
    submit(root.querySelector('.assignment-form'));
    await flush();
    expect(JSON.parse(fetchImpl.mock.calls[1][1].body)).toEqual({
      assignee: null,
    });
    expect(new URL(fetchImpl.mock.calls[1][0]).pathname).toMatch(/\/assign$/);
  });
  it.each([
    [409, ui.conflict],
    [401, ui.unauthorized],
    [503, ui.unavailable],
  ])(
    'explains HTTP %i in Spanish without interpreting hostile API errors',
    async (status, expected) => {
      const staff = session();
      const root = mount();
      const fetchImpl = vi.fn(async () =>
        json(
          { error: { code: 'test', message: '<script>bad()</script>' } },
          status,
        ),
      );
      const api = createApiClient({ staff, fetchImpl });
      controls(root, { report: report({ state: 'nuevo' }), api, staff });
      root.querySelector('[name="to"]').value = 'en_revision';
      submit(root.querySelector('.transition-form'));
      await flush();
      expect(root.textContent).toContain(expected);
      expect(root.querySelector('script')).toBeNull();
      expect(root.querySelector('button[type="submit"]').disabled).toBe(false);
    },
  );
});

describe('queue tabs and pagination', () => {
  it('offers no write controls or queue fetch without a staff token', async () => {
    const root = mount();
    const fetchImpl = vi.fn();
    const page = createTriage(root, {
      api: createApiClient({ fetchImpl }),
      staff: { getToken: () => '' },
    });
    cleanups.push(() => page.destroy());
    await flush();
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(root.textContent).toContain(ui.staffNeeded);
    expect(root.querySelector('.triage-toolbar').hidden).toBe(true);
    expect(root.querySelector('.queue-row')).toBeNull();
  });
  it('loads the review queue oldest first, exposes age, counts "En revisión" and offers no rejected-by-verifier queue', async () => {
    const staff = session('supervisor');
    const root = mount();
    const fetchImpl = vi.fn(async () =>
      json({
        items: [report({ state: 'nuevo', age_hours: 73 })],
        total: 1,
        limit: 25,
        offset: 0,
      }),
    );
    const page = createTriage(root, {
      api: createApiClient({ staff, fetchImpl }),
      staff,
    });
    cleanups.push(() => page.destroy());
    await flush();
    expect(new URL(fetchImpl.mock.calls[0][0]).searchParams.get('tab')).toBe(
      'review',
    );
    expect(root.querySelector('.age-badge').textContent).toBe(ui.age(73));
    const tabs = root.querySelectorAll('[role="tab"]');
    expect([...tabs].map((tab) => tab.firstChild.textContent)).toEqual([
      ui.review,
      ui.in_review,
      ui.in_work,
    ]);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    // Both badges carry a count: the second tab is fetched for its total.
    expect(
      [...tabs].map((tab) => tab.querySelector('.queue-tab-count').textContent),
    ).toEqual(['1', '1', '1']);
    expect(root.querySelector('#queue-rejected')).toBeNull();
    expect(root.textContent).not.toContain('Rechazadas');
    expect(root.querySelector('.triage-foot')).toBeNull();
  });
  it('paginates in batches of 25', async () => {
    const staff = session();
    const root = mount();
    const fetchImpl = vi.fn(async () =>
      json({ items: [], total: 51, limit: 25, offset: 0 }),
    );
    const page = createTriage(root, {
      api: createApiClient({ staff, fetchImpl }),
      staff,
    });
    cleanups.push(() => page.destroy());
    await flush();
    const next = [...root.querySelectorAll('button')].find(
      (button) => button.textContent === ui.next,
    );
    next.click();
    await flush();
    const query = fetchImpl.mock.calls
      .map(([url]) => new URL(url).searchParams)
      .find((params) => params.get('offset'));
    expect(query.get('offset')).toBe('25');
    expect(query.get('limit')).toBe('25');
    expect(query.get('tab')).toBe('review');
  });
});

describe('"En revisión" tab', () => {
  it('lists reports already moved to review, by click or arrow key', async () => {
    const staff = session('operator');
    const root = mount();
    const fetchImpl = vi.fn(async (url) =>
      json(
        new URL(url).searchParams.get('tab') === 'in_review'
          ? { items: [], total: 0, limit: 25, offset: 0 }
          : {
              items: [report({ state: 'nuevo' })],
              total: 1,
              limit: 25,
              offset: 0,
            },
      ),
    );
    const page = createTriage(root, {
      api: createApiClient({ staff, fetchImpl }),
      staff,
    });
    cleanups.push(() => page.destroy());
    await flush();
    const [review, inReview] = root.querySelectorAll('[role="tab"]');
    review.focus();
    review.dispatchEvent(
      new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    await flush();
    expect(inReview.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(inReview);
    expect(root.querySelector('.triage-sub').textContent).toBe(
      ui.triageSubs.in_review,
    );
    expect(root.querySelector('.queue-empty').textContent).toBe(
      ui.queueEmpty.in_review,
    );
    const last = new URL(fetchImpl.mock.calls.at(-3)[0]).searchParams;
    expect(last.get('tab')).toBe('in_review');
    review.click();
    await flush();
    expect(review.getAttribute('aria-selected')).toBe('true');
    expect(root.querySelector('.queue-row')).not.toBeNull();
  });
});

describe('triage report detail', () => {
  it('opens the full report beside the queue with state change and department assignment', async () => {
    const staff = session('operator');
    const root = mount();
    const item = report({ state: 'en_revision', category: 'street_light' });
    const fetchImpl = vi.fn(async (url) =>
      new URL(url).pathname.endsWith(`/reports/${item.id}`)
        ? json({ ...item, note: 'Tramo sin luz' })
        : json({ items: [item], total: 1, limit: 25, offset: 0 }),
    );
    const page = createTriage(root, {
      api: createApiClient({ staff, fetchImpl }),
      staff,
    });
    cleanups.push(() => page.destroy());
    await flush();
    const title = root.querySelector('.queue-title');
    title.dispatchEvent(
      new window.MouseEvent('click', { bubbles: true, cancelable: true }),
    );
    await flush();
    const detail = root.querySelector('#triage-detail');
    expect(detail.hidden).toBe(false);
    expect(root.querySelector('.queue-row').getAttribute('aria-current')).toBe(
      'true',
    );
    expect(detail.textContent).toContain('Tramo sin luz');
    expect(detail.querySelector('.current-state').textContent).toBe(
      'Estado actual: En revisión',
    );
    const options = [...detail.querySelectorAll('[name="to"] option')].map(
      (option) => option.value,
    );
    expect(options).toEqual([
      '',
      'nuevo',
      'en_proceso',
      'no_procede',
      'duplicado',
    ]);
    // Operators choose from the department list (no free text, A8).
    const assignee = detail.querySelector('[name="assignee"]');
    expect(assignee.tagName).toBe('SELECT');
    expect([...assignee.options].map((option) => option.textContent)).toEqual([
      'Sin asignar',
      'Obras Públicas',
      'Alumbrado Público',
      'EMPAGUA (agua y drenajes)',
      'Limpieza y Ornato',
      'Movilidad y Accesibilidad',
    ]);
    detail.querySelector('.assign-suggest').click();
    expect(assignee.value).toBe('Alumbrado Público');
    expect(
      detail.querySelector('.triage-detail-full').getAttribute('href'),
    ).toContain(item.id);
    detail.dispatchEvent(
      new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    expect(detail.hidden).toBe(true);
    expect(document.activeElement).toBe(title);
  });
  it('sending a report back to "Nuevo" says it is in "Por revisar"', async () => {
    const staff = session('operator');
    const root = mount();
    const item = report({ state: 'en_revision', assignee: 'Obras Públicas' });
    let state = 'en_revision';
    const fetchImpl = vi.fn(async (url, init = {}) => {
      const path = new URL(url).pathname;
      if (path.endsWith('/transition')) {
        state = JSON.parse(init.body).to;
        return json({ ...item, state, state_group: 'open' });
      }
      if (path.endsWith(`/reports/${item.id}`))
        return json({ ...item, state, state_group: 'open' });
      return json({ items: [item], total: 1, limit: 25, offset: 0 });
    });
    const page = createTriage(root, {
      api: createApiClient({ staff, fetchImpl }),
      staff,
    });
    cleanups.push(() => page.destroy());
    await flush();
    root
      .querySelector('.queue-title')
      .dispatchEvent(
        new window.MouseEvent('click', { bubbles: true, cancelable: true }),
      );
    await flush();
    const detail = root.querySelector('#triage-detail');
    detail.querySelector('[name="to"]').value = 'nuevo';
    submit(detail.querySelector('.transition-form'));
    await flush();
    expect(state).toBe('nuevo');
    expect(root.querySelector('.triage-notice').textContent).toContain(
      'Bache pasó a «Nuevo». Lo encuentras en la pestaña «Por revisar».',
    );
  });
  it('explains that a hidden report can only be restored', () => {
    const root = mount();
    controls(root, {
      report: report({
        state: 'oculto',
        events: [
          {
            at: '2026-11-19T19:00:00Z',
            actor_role: 'supervisor',
            from_state: 'nuevo',
            to_state: 'oculto',
          },
        ],
      }),
      api: {},
      staff: session('supervisor'),
    });
    expect(root.textContent).toContain(ui.hiddenRestoreOnly('Nuevo'));
  });
});

describe('shareable contract filters', () => {
  it('round trips all filter dimensions without serializing credentials or private fields', () => {
    const filters = {
      bbox: [-91, 14, -90, 15],
      category: 'pothole',
      state_group: 'open',
      state: 'en_revision',
      created_from: '2026-11-01',
      created_to: '2026-11-19',
      assignee: 'Cuadrilla A & B',
      sort: 'age_in_state',
      include_old: 'true',
    };
    const hash = filtersHash('#/panel', {
      ...filters,
      token,
      internal_note: 'private',
    });
    expect(hash).not.toContain(token);
    expect(hash).not.toContain('private');
    expect(parseFilters(hash)).toEqual(filters);
  });
  it('drops invalid states, sorts, dates, bounding boxes and arbitrary token parameters', () => {
    expect(
      parseFilters(
        '#/?state=script&state_group=invalid&sort=random&bbox=1,2,3&created_from=bad&token=secret',
      ),
    ).toEqual({});
    expect(parseFilters('#/?include_old=false&category=unknown')).toEqual({});
    expect(parseFilters('#/?assignee=' + 'a'.repeat(61))).toEqual({});
  });
});

describe('triage quick move', () => {
  it('"Pasar a revisión" posts the move, reloads the queue and says where the report went', async () => {
    const staff = session('operator');
    const root = mount();
    const item = report({ state: 'nuevo' });
    let moved = false;
    const fetchImpl = vi.fn(async (url, init = {}) => {
      if (String(url).endsWith('/transition')) {
        moved = true;
        expect(JSON.parse(init.body)).toEqual({ to: 'en_revision' });
        return json(report({ id: item.id, state: 'en_revision' }));
      }
      return json({
        items: moved ? [] : [item],
        total: moved ? 0 : 1,
        limit: 25,
        offset: 0,
      });
    });
    const page = createTriage(root, {
      api: createApiClient({ staff, fetchImpl }),
      staff,
    });
    cleanups.push(() => page.destroy());
    await flush();
    const quick = root.querySelector('.queue-quick');
    expect(quick.textContent).toBe('Pasar a revisión');
    quick.click();
    expect(quick.disabled).toBe(true);
    for (let i = 0; i < 6; i++) await flush();
    const notice = root.querySelector('.triage-notice');
    expect(notice.hidden).toBe(false);
    expect(notice.getAttribute('role')).toBe('status');
    expect(notice.textContent).toContain('En revisión');
    expect(notice.querySelector('a').getAttribute('href')).toContain(
      `#/reports/${item.id}`,
    );
    expect(root.querySelector('.queue-quick')).toBeNull();
    expect(root.textContent).toContain(ui.queueEmpty.review);
    notice.querySelector('.triage-notice-close').click();
    expect(notice.hidden).toBe(true);
  });
});

describe('triage "Más" panel', () => {
  it('closes on a click outside and on Escape', async () => {
    const staff = session('supervisor');
    const root = mount();
    const fetchImpl = vi.fn(async () =>
      json({
        items: [report({ state: 'nuevo' })],
        total: 1,
        limit: 25,
        offset: 0,
      }),
    );
    const page = createTriage(root, {
      api: createApiClient({ staff, fetchImpl }),
      staff,
    });
    cleanups.push(() => page.destroy());
    await flush();
    const more = root.querySelector('.queue-more');
    more.open = true;
    more
      .querySelector('select')
      .dispatchEvent(new window.Event('pointerdown', { bubbles: true }));
    expect(more.open).toBe(true);
    document.body.dispatchEvent(
      new window.Event('pointerdown', { bubbles: true }),
    );
    expect(more.open).toBe(false);
    more.open = true;
    more
      .querySelector('select')
      .dispatchEvent(
        new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
      );
    expect(more.open).toBe(false);
  });
});

describe('triage filters, work tab and undo', () => {
  const setup = async (item, role = 'supervisor') => {
    const staff = session(role);
    const root = mount();
    const sent = [];
    const fetchImpl = vi.fn(async (url, init = {}) => {
      const { pathname } = new URL(url);
      if (pathname.endsWith('/transition')) {
        sent.push(JSON.parse(init.body).to);
        return json({
          ...item,
          state: sent.at(-1),
          state_group: STATE_GROUPS[sent.at(-1)],
        });
      }
      if (pathname.endsWith(`/reports/${item.id}`)) return json(item);
      return json({ items: [item], total: 1, limit: 25, offset: 0 });
    });
    const page = createTriage(root, {
      api: createApiClient({ staff, fetchImpl }),
      staff,
    });
    cleanups.push(() => page.destroy());
    await flush();
    const last = (tab) =>
      fetchImpl.mock.calls
        .map(([url]) => new URL(url).searchParams)
        .filter((params) => params.get('tab') === tab)
        .at(-1);
    return { root, sent, last };
  };
  const pick = async (node, value) => {
    node.value = value;
    node.dispatchEvent(new window.Event('change'));
    await flush();
  };

  it('sends every filter to all three tabs and clears them together', async () => {
    const { root, last } = await setup(report({ state: 'nuevo' }));
    expect(last('review').get('include_old')).toBe('true');
    const [category, department, zone] = root.querySelectorAll(
      '.triage-toolbar select',
    );
    await pick(category, 'pothole');
    await pick(department, 'Obras Públicas');
    await pick(zone, '10');
    root.querySelector('.triage-late input').click();
    await flush();
    root.querySelector('.triage-search').value = ' escuela ';
    submit(root.querySelector('.triage-toolbar'));
    await flush();
    for (const tab of ['review', 'in_review', 'in_work']) {
      const params = last(tab);
      expect(params.get('category')).toBe('pothole');
      expect(params.get('assignee')).toBe('Obras Públicas');
      expect(params.get('bbox').split(',')).toHaveLength(4);
      expect(params.get('overdue')).toBe('true');
      expect(params.get('q')).toBe('escuela');
      expect(params.get('limit')).toBe(tab === 'review' ? '25' : '1');
    }
    await pick(department, '-');
    expect(last('review').get('unassigned')).toBe('true');
    expect(last('review').get('assignee')).toBeNull();
    root.querySelector('.triage-clear').click();
    await flush();
    expect([...last('review').keys()].sort()).toEqual([
      'include_old',
      'limit',
      'tab',
    ]);
    expect(root.querySelector('.triage-search').value).toBe('');
  });
  it('undoes a quick move', async () => {
    const { root, sent } = await setup(report({ state: 'en_revision' }));
    const quick = root.querySelector('.queue-quick');
    expect(quick.textContent).toBe('Iniciar trabajo');
    quick.click();
    for (let i = 0; i < 6; i++) await flush();
    root.querySelector('.triage-notice-undo').click();
    for (let i = 0; i < 6; i++) await flush();
    expect(sent).toEqual(['en_proceso', 'en_revision']);
    expect(root.querySelector('.triage-notice').textContent).toContain(
      ui.undone,
    );
  });
  it('"Marcar resuelto" opens the form with the state chosen instead of closing at once', async () => {
    const { root, sent } = await setup(
      report({ state: 'en_proceso' }),
      'operator',
    );
    const quick = root.querySelector('.queue-quick');
    expect(quick.textContent).toBe('Marcar resuelto');
    quick.click();
    for (let i = 0; i < 4; i++) await flush();
    expect(sent).toEqual([]);
    expect(root.querySelector('#triage-detail [name="to"]').value).toBe(
      'resuelto',
    );
    expect(document.activeElement.name).toBe('internal_note');
  });
  it('selects every report of the page', async () => {
    const { root } = await setup(report({ state: 'nuevo' }));
    root.querySelector('.queue-all input').click();
    expect(root.querySelector('.triage-bulk').hidden).toBe(false);
    expect(root.querySelector('.queue-select input').checked).toBe(true);
    root.querySelector('.queue-all input').click();
    expect(root.querySelector('.triage-bulk').hidden).toBe(true);
  });
});
