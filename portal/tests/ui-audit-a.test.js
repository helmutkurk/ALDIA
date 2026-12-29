// Fixes A1-A13 from docs/UI_AUDIT_2026-12-15.md.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createLanding } from '../src/landing.js';
import { createPortal } from '../src/main.js';
import { createReportMap } from '../src/map.js';
import { createApiClient } from '../src/api.js';
import { createStaffSession } from '../src/staff.js';
import { createStaffActions } from '../src/actions.js';
import { createTriage } from '../src/triage.js';
import { createReportDetails } from '../src/report-details.js';
import { historyList } from '../src/report-extras.js';
import { explainCard } from '../src/dashboard-panel.js';
import { isReport, isClusterPage } from '../src/api-validation.js';
import { watchTheme } from '../src/theme.js';
import { STATE_GROUPS } from '../src/states.js';
import { report as baseReport } from './fixtures.js';

const report = (overrides = {}) =>
  baseReport({
    ...(overrides.state ? { state_group: STATE_GROUPS[overrides.state] } : {}),
    ...overrides,
  });
const token = 'synthetic-staff-token-for-unit-tests-only';
const cleanups = [];
const flush = async () => {
  for (let i = 0; i < 16; i++) await Promise.resolve();
};
const json = (body) =>
  new Response(JSON.stringify(body), {
    headers: { 'Content-Type': 'application/json' },
  });
function session(role) {
  const staff = createStaffSession();
  cleanups.push(() => staff.destroy());
  staff.setToken(token, role);
  return staff;
}

afterEach(() => {
  cleanups
    .splice(0)
    .reverse()
    .forEach((cleanup) => cleanup());
  document.body.replaceChildren();
  window.sessionStorage.clear();
  window.history.replaceState(null, '', '/');
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function portal({ staff } = {}) {
  const panelElement = document.createElement('aside');
  const mapElement = document.createElement('div');
  const landingElement = document.createElement('div');
  document.body.append(panelElement, mapElement, landingElement);
  const map = {
    getBbox: () => [-91, 14, -90, 15],
    renderReports: vi.fn(),
    focusReport: vi.fn(),
    flyToPlace: vi.fn(),
    invalidateSize: vi.fn(),
    destroy: vi.fn(),
  };
  const api = {
    getReports: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    getStats: vi.fn().mockResolvedValue({ total: 0 }),
    getCsvUrl: () => '/api/reports.csv',
  };
  const app = createPortal({
    panelElement,
    mapElement,
    landingElement,
    api,
    mapFactory: () => map,
    ...(staff ? { staff } : {}),
  });
  cleanups.push(() => app.destroy());
  return { landingElement };
}

describe('A1 and A14: sign-in is the first screen', () => {
  const reload = () => {
    cleanups.splice(0).forEach((cleanup) => cleanup());
    document.body.replaceChildren();
    return portal();
  };
  it('opens on sign-in again after a reload', () => {
    window.sessionStorage.clear();
    expect(
      portal().landingElement.querySelector('.landing-form'),
    ).not.toBeNull();
    expect(
      reload().landingElement.querySelector('.landing-form'),
    ).not.toBeNull();
  });
  it('remembers the public map for the tab', () => {
    window.sessionStorage.clear();
    portal().landingElement.querySelector('.landing-skip').click();
    expect(reload().landingElement.querySelector('.landing-form')).toBeNull();
    window.sessionStorage.clear();
  });
  it('keeps the current page when a saved session is restored', () => {
    window.sessionStorage.clear();
    window.history.replaceState(null, '', '/#/triage');
    const staff = createStaffSession();
    cleanups.push(() => staff.destroy());
    const { landingElement } = portal({ staff });
    staff.setUser({ username: 'operadora', role: 'operator' });
    expect(landingElement.hidden).toBe(true);
    expect(window.location.hash).toBe('#/triage');
    window.history.replaceState(null, '', '/#/');
  });
});

describe('expired session', () => {
  it('opens the normal sign-in page with the reason, not a second form over the portal', () => {
    const staff = createStaffSession();
    cleanups.push(() => staff.destroy());
    const { landingElement } = portal({ staff });
    staff.setToken(token, 'operator');
    staff.clear();
    expect(landingElement.querySelectorAll('.landing-form')).toHaveLength(1);
    expect(landingElement.querySelector('.landing-status').textContent).toBe(
      'Tu sesión terminó. Inicia sesión de nuevo para continuar.',
    );
    expect(document.querySelector('.staff-panel').open).toBe(false);
  });
  it('says that the credentials are wrong after a failed sign-in', async () => {
    const root = document.createElement('div');
    document.body.append(root);
    const staff = createStaffSession();
    const landing = createLanding(root, {
      staff,
      api: { login: vi.fn().mockRejectedValue({ status: 401 }) },
    });
    cleanups.push(() => landing.destroy());
    root.querySelector('#landing-username').value = 'amigo6';
    root.querySelector('#landing-password').value = 'incorrecta';
    root
      .querySelector('form')
      .dispatchEvent(new window.Event('submit', { cancelable: true }));
    await Promise.resolve();
    await Promise.resolve();
    expect(root.querySelector('.landing-status').textContent).toBe(
      'El usuario o la contraseña no son correctos.',
    );
    expect(document.activeElement.id).toBe('landing-password');
  });
});

describe('A2: staff start on open reports, oldest first', () => {
  it('rewrites a plain map link after sign-in', () => {
    window.history.replaceState(null, '', '/#/');
    const staff = createStaffSession();
    cleanups.push(() => staff.destroy());
    portal({ staff });
    staff.setToken(token, 'operator');
    const params = new URLSearchParams(window.location.hash.split('?')[1]);
    expect(params.get('state_group')).toBe('open');
    expect(params.get('sort')).toBe('oldest');
  });
});

describe('A3: clusters show unresolved work', () => {
  it('accepts "pending", colours fully resolved groups and says how many wait', () => {
    expect(
      isClusterPage({
        clusters: [{ lat: 14.6, lon: -90.5, count: 3, ids: [], pending: 2 }],
        total: 3,
      }),
    ).toBe(true);
    expect(
      isClusterPage({
        clusters: [{ lat: 14.6, lon: -90.5, count: 3, ids: [], pending: 4 }],
        total: 3,
      }),
    ).toBe(false);
    const container = document.createElement('div');
    document.body.append(container);
    Object.defineProperties(container, {
      clientWidth: { value: 800 },
      clientHeight: { value: 600 },
    });
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const view = createReportMap(container, {
      onBoundsChange: vi.fn(),
      onSelect: vi.fn(),
      zoom: 12,
    });
    cleanups.push(() => view.destroy());
    view.renderClusters([
      { lat: 14.6, lon: -90.5, count: 5, ids: [], pending: 2 },
      { lat: 14.62, lon: -90.52, count: 3, ids: [], pending: 0 },
    ]);
    const bubbles = [...container.querySelectorAll('.cluster-count')];
    expect(
      bubbles.map((b) => b.classList.contains('cluster-count--done')),
    ).toEqual([false, true]);
    const labels = [...container.querySelectorAll('.cluster-marker')].map((m) =>
      m.getAttribute('aria-label'),
    );
    expect(labels[0]).toContain('2 sin resolver');
  });
});

describe('A7: bulk actions and shortcuts in triage', () => {
  it('assigns every selected report to a department and reports the result', async () => {
    const staff = session('operator');
    const root = document.createElement('section');
    document.body.append(root);
    const items = [
      report({ id: window.crypto.randomUUID() }),
      report({ id: window.crypto.randomUUID() }),
    ];
    const assigned = [];
    const fetchImpl = vi.fn(async (url, init = {}) => {
      if (String(url).endsWith('/assign')) {
        assigned.push(JSON.parse(init.body).assignee);
        return json(items[0]);
      }
      return json({ items, total: 2, limit: 25, offset: 0 });
    });
    const page = createTriage(root, {
      api: createApiClient({ staff, fetchImpl }),
      staff,
    });
    cleanups.push(() => page.destroy());
    await flush();
    const bulk = root.querySelector('.triage-bulk');
    expect(bulk.hidden).toBe(true);
    for (const box of root.querySelectorAll('.queue-select input')) box.click();
    expect(bulk.hidden).toBe(false);
    expect(bulk.textContent).toContain('2 reportes seleccionados');
    bulk.querySelector('select').value = 'Obras Públicas';
    bulk.querySelector('button').click();
    for (let i = 0; i < 6; i++) await flush();
    expect(assigned).toEqual(['Obras Públicas', 'Obras Públicas']);
    expect(root.querySelector('.triage-notice').textContent).toContain(
      '2 reportes actualizados',
    );
  });

  it('J moves focus down the queue and "?" opens the help', async () => {
    const staff = session('operator');
    const root = document.createElement('section');
    document.body.append(root);
    const items = [
      report({ id: window.crypto.randomUUID() }),
      report({ id: window.crypto.randomUUID() }),
    ];
    const fetchImpl = vi.fn(async () =>
      json({ items, total: 2, limit: 25, offset: 0 }),
    );
    const page = createTriage(root, {
      api: createApiClient({ staff, fetchImpl }),
      staff,
    });
    cleanups.push(() => page.destroy());
    await flush();
    const press = (key) =>
      root.dispatchEvent(
        new window.KeyboardEvent('keydown', {
          key,
          bubbles: true,
          cancelable: true,
        }),
      );
    const links = root.querySelectorAll('.queue-title');
    press('j');
    expect(document.activeElement).toBe(links[0]);
    links[0].dispatchEvent(
      new window.KeyboardEvent('keydown', {
        key: 'j',
        bubbles: true,
        cancelable: true,
      }),
    );
    expect(document.activeElement).toBe(links[1]);
    press('?');
    expect(root.querySelector('.triage-shortcuts').open).toBe(true);
  });
});

describe('A8: assignment by department', () => {
  it('admins keep free text with department suggestions', () => {
    const staff = createStaffSession();
    cleanups.push(() => staff.destroy());
    staff.setUser({ username: 'admin-demo', role: 'admin' });
    const root = document.createElement('section');
    const actions = createStaffActions(root, {
      report: report({ state: 'en_revision' }),
      api: {},
      staff,
    });
    cleanups.push(() => actions.destroy());
    const assignee = root.querySelector('[name="assignee"]');
    expect(assignee.tagName).toBe('INPUT');
    expect(
      root.querySelector(`#${assignee.getAttribute('list')}`),
    ).not.toBeNull();
  });

  it('keeps an earlier free-text assignee selectable for operators', () => {
    const staff = session('operator');
    const root = document.createElement('section');
    const actions = createStaffActions(root, {
      report: report({ state: 'en_revision', assignee: 'Cuadrilla 4' }),
      api: {},
      staff,
    });
    cleanups.push(() => actions.destroy());
    expect(root.querySelector('[name="assignee"]').value).toBe('Cuadrilla 4');
  });
});

describe('A9: history, and no due dates', () => {
  it('shows no deadline, although the API still sends one', () => {
    const late = report({ due_at: '2020-01-01T00:00:00Z' });
    expect(isReport(late)).toBe(true);
    expect(isReport(report({ due_at: 'tomorrow' }))).toBe(false);
    expect(createReportDetails(late).textContent).not.toMatch(/venc|vence/i);
  });

  it('lists only when the report was received and verified', () => {
    const history = historyList(
      report({
        verified_at: '2026-12-01T10:00:00Z',
        events: [
          {
            at: '2026-12-01T09:00:00Z',
            actor: 'system',
            actor_role: 'system',
            from_state: null,
            to_state: 'nuevo',
            public_note: null,
          },
          {
            at: '2026-12-02T09:00:00Z',
            actor: 'ana.operadora',
            actor_role: 'operator',
            from_state: 'nuevo',
            to_state: 'en_proceso',
            public_note: 'Cuadrilla enviada',
            internal_note: 'llamar al vecino',
          },
        ],
      }),
    );
    const steps = history.querySelectorAll('li');
    expect(steps).toHaveLength(1);
    expect(steps[0].textContent).toContain('Recibido y verificado');
    expect(history.textContent).not.toContain('Cuadrilla enviada');
    expect(history.textContent).not.toContain('ana.operadora');
    expect(history.textContent).not.toContain('llamar al vecino');
  });
});

describe('A11 to A13: statistics help, print and legend', () => {
  it('explains each number in plain words', () => {
    const box = explainCard();
    expect(box.tagName).toBe('DETAILS');
    expect(box.querySelectorAll('dt')).toHaveLength(4);
    expect(box.textContent).not.toMatch(/mediana|percentil|p90/i);
  });

  it('prints in the light theme and restores the chosen one', () => {
    window.localStorage.setItem('aldia-theme', 'dark');
    const stop = watchTheme();
    cleanups.push(() => {
      stop();
      window.localStorage.removeItem('aldia-theme');
    });
    expect(document.documentElement.dataset.theme).toBe('dark');
    window.dispatchEvent(new window.Event('beforeprint'));
    expect(document.documentElement.dataset.theme).toBe('light');
    window.dispatchEvent(new window.Event('afterprint'));
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
