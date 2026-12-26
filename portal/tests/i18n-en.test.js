import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { report } from './fixtures.js';

let header;
beforeEach(() => {
  vi.resetModules();
  window.localStorage.clear();
  vi.spyOn(window.navigator, 'language', 'get').mockReturnValue('en-GB');
});
afterEach(() => {
  header?.destroy();
  header = null;
  window.localStorage.clear();
  document.body.replaceChildren();
});

it('boots in English from the browser, translates shell/categories/states and sets document language', async () => {
  await import('../src/main.js');
  const { createSiteHeader } = await import('../src/header.js');
  const { createReportDetails } = await import('../src/report-details.js');
  const { formatDate, t, ui } = await import('../src/i18n.js');
  const { categoryLabel } = await import('../src/categories.js');
  const root = document.createElement('header');
  document.body.append(root);
  header = createSiteHeader(root, { onStaff: vi.fn() });
  expect(document.documentElement.lang).toBe('en');
  expect(document.title).toBe('Aldia · Citizen reports');
  expect(root.querySelector('.map-link').textContent).toBe('Map');
  expect(root.querySelector('.dashboard-link').textContent).toBe('Statistics');
  expect(root.querySelector('select').textContent).toBe('LightDark');
  expect(
    root.querySelector('[aria-label="English"]').getAttribute('aria-pressed'),
  ).toBe('true');
  expect(categoryLabel('pothole')).toBe('Pothole');
  expect(categoryLabel('unknown-api-category')).toBe('unknown-api-category');
  expect(ui.states.en_proceso).toBe('In progress');
  expect(ui.states.duplicado).toBe('Duplicate');
  const data = report({
    category: 'pothole',
    public_note: 'Texto original del API <strong>literal</strong>',
  });
  const details = createReportDetails(data);
  expect(details.querySelector('h2').textContent).toBe('Pothole');
  expect(details.querySelector('.public-note').textContent).toBe(
    data.public_note,
  );
  expect(details.querySelector('.public-note strong')).toBeNull();
  expect(formatDate(data.captured_at)).toBe(
    new Intl.DateTimeFormat('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
      hour12: false,
      timeZone: 'America/Guatemala',
    }).format(new Date(data.captured_at)),
  );
  expect(t.totalReports(12345)).toBe('Total reports: 12,345');
});

it('a saved Spanish preference wins over an English browser', async () => {
  window.localStorage.setItem('aldia-locale', 'es');
  const { t, ui } = await import('../src/i18n.js');
  expect(t.portalTitle).toBe('Reportes ciudadanos');
  expect(ui.nextStep.en_revision).toBe('Pasar a revisión');
});

it('uses English relative dates and queue actions', async () => {
  const { relativeDate } = await import('../src/report-row.js');
  const { ui } = await import('../src/i18n.js');
  expect(
    relativeDate('2026-12-01T00:00:00Z', Date.parse('2026-12-03T00:00:00Z')),
  ).toBe('2 days ago');
  expect(
    relativeDate('2026-12-03T00:00:00Z', Date.parse('2026-12-03T00:00:00Z')),
  ).toBe('just now');
  expect(ui.nextStep.en_revision).toBe('Send for review');
  expect(ui.range(1, 25, 12345)).toBe('1 to 25 of 12,345 reports');
});
