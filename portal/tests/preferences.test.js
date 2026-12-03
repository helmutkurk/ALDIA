import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  LOCALE_KEY,
  readLocale,
  saveLocale,
  selectLocale,
} from '../src/locale.js';
import { dictionaries, formatDate } from '../src/i18n.js';
import { createPreferences } from '../src/preferences.js';
import {
  THEME_KEY,
  readTheme,
  saveTheme,
  selectTheme,
  watchTheme,
} from '../src/theme.js';

let destroy = () => {};
afterEach(() => {
  destroy();
  destroy = () => {};
  window.localStorage.clear();
  document.body.replaceChildren();
  delete document.documentElement.dataset.theme;
  vi.unstubAllGlobals();
});

const mediaQuery = (dark = false) => {
  const query = new window.EventTarget();
  query.matches = dark;
  vi.stubGlobal('matchMedia', () => query);
  return (value) => {
    query.matches = value;
    query.dispatchEvent(new window.Event('change'));
  };
};

/** Recursively compare keys and value types, including functions and array entries. */
function shape(value) {
  return value && typeof value === 'object'
    ? Object.fromEntries(
        Object.entries(value).map(([key, child]) => [key, shape(child)]),
      )
    : typeof value;
}

describe('locale selection and copy', () => {
  it.each([
    ['en', 'es-GT', 'en'],
    ['es', 'en-US', 'es'],
    [null, 'en-GB', 'en'],
    [null, 'ES-mx', 'es'],
    ['invalid', 'en-US', 'en'],
    [null, 'de-DE', 'es'],
    [null, undefined, 'es'],
  ])('saved %s and browser %s select %s', (saved, browser, expected) => {
    expect(selectLocale(saved, browser)).toBe(expected);
  });
  it('persists only supported locales and restores the preference on next load', () => {
    expect(saveLocale('en')).toBe(true);
    expect(window.localStorage.getItem(LOCALE_KEY)).toBe('en');
    expect(readLocale()).toBe('en');
    expect(saveLocale('de')).toBe(false);
    expect(readLocale()).toBe('en');
  });
  it('uses the browser language when storage is denied', () => {
    vi.spyOn(window.Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    vi.spyOn(window.navigator, 'language', 'get').mockReturnValue('en-GB');
    expect(readLocale()).toBe('en');
  });
  it('English has every Spanish key, with the same nested shape and types', () => {
    expect(shape(dictionaries.en.t)).toEqual(shape(dictionaries.es.t));
    expect(shape(dictionaries.en.ui)).toEqual(shape(dictionaries.es.ui));
  });
  it('keeps Spanish dates in Guatemala time and uses localized numbers', () => {
    expect(formatDate('2026-12-03T02:05:00Z')).toBe(
      new Intl.DateTimeFormat('es-GT', {
        dateStyle: 'medium',
        timeStyle: 'short',
        hour12: false,
        timeZone: 'America/Guatemala',
      }).format(new Date('2026-12-03T02:05:00Z')),
    );
    expect(dictionaries.es.t.totalReports(12345)).toContain(
      new Intl.NumberFormat('es-GT').format(12345),
    );
    expect(formatDate('invalid')).toBe(dictionaries.es.t.unknownDate);
  });
  it('stores language and reloads the current route only when changed', () => {
    mediaQuery();
    const reload = vi.fn();
    const controls = createPreferences({ reload });
    destroy = controls.destroy;
    document.body.append(controls.root);
    const buttons = controls.root.querySelectorAll('button');
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
    buttons[0].click();
    expect(reload).not.toHaveBeenCalled();
    buttons[1].click();
    expect(readLocale()).toBe('en');
    expect(reload).toHaveBeenCalledOnce();
  });
  it('explains unavailable preference storage without reloading', () => {
    mediaQuery();
    vi.spyOn(window.Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    const reload = vi.fn();
    const controls = createPreferences({ reload });
    destroy = controls.destroy;
    controls.root.querySelectorAll('button')[1].click();
    expect(reload).not.toHaveBeenCalled();
    expect(controls.root.querySelector('[role="status"]').textContent).toBe(
      dictionaries.es.ui.preferenceError,
    );
  });
});

describe('theme selection and persistence', () => {
  it.each([
    [null, true, 'dark'],
    ['invalid', false, 'light'],
    ['system', true, 'dark'],
    ['system', false, 'light'],
    ['light', true, 'light'],
    ['dark', false, 'dark'],
  ])('preference %s with dark OS %s selects %s', (saved, dark, expected) => {
    expect(selectTheme(saved, dark)).toBe(expected);
  });
  it('follows OS changes, persists overrides, and resumes following System', () => {
    const changeOS = mediaQuery(true);
    destroy = watchTheme();
    expect(document.documentElement.dataset.theme).toBe('dark');
    changeOS(false);
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(saveTheme('dark')).toBe(true);
    expect(readTheme()).toBe('dark');
    expect(window.localStorage.getItem(THEME_KEY)).toBe('dark');
    changeOS(false);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(saveTheme('system')).toBe(true);
    expect(document.documentElement.dataset.theme).toBe('light');
    changeOS(true);
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(saveTheme('invalid')).toBe(false);
    expect(readTheme()).toBe('system');
  });
  it('restores a persisted theme and synchronizes controls and other tabs', () => {
    mediaQuery(true);
    window.localStorage.setItem(THEME_KEY, 'light');
    const controls = createPreferences();
    destroy = controls.destroy;
    const select = controls.root.querySelector('select');
    expect(select.value).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    select.value = 'dark';
    select.dispatchEvent(new window.Event('change'));
    expect(readTheme()).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    window.localStorage.setItem(THEME_KEY, 'light');
    window.dispatchEvent(
      new window.StorageEvent('storage', { key: THEME_KEY }),
    );
    expect(select.value).toBe('light');
    expect(document.documentElement.dataset.theme).toBe('light');
  });
  it('still follows the OS when storage is denied', () => {
    mediaQuery(true);
    vi.spyOn(window.Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    destroy = watchTheme();
    expect(readTheme()).toBe('system');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
  it('removes system listeners when controls are destroyed', () => {
    const changeOS = mediaQuery(false);
    const stop = watchTheme();
    stop();
    changeOS(true);
    expect(document.documentElement.dataset.theme).toBe('light');
  });
  it('authorizes only the pre-paint bootstrap with its exact CSP hash', () => {
    const html = readFileSync('index.html', 'utf8');
    const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
    const hash = createHash('sha256').update(script).digest('base64');
    const nginx = readFileSync('nginx.conf', 'utf8');
    expect(nginx).toContain(`script-src 'self' 'sha256-${hash}';`);
    expect(nginx).not.toMatch(/script-src[^;]*'unsafe-inline'/);
    expect(html.indexOf('<script>')).toBeLessThan(html.indexOf('rel="icon"'));
  });
  it.each([
    ['dark', false],
    ['light', true],
    ['system', true],
    ['garbage', false],
    [null, true],
  ])(
    'pre-paint bootstrap matches runtime selection for %s / %s',
    (saved, dark) => {
      const html = readFileSync('index.html', 'utf8');
      const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
      mediaQuery(dark);
      if (saved !== null) window.localStorage.setItem(THEME_KEY, saved);
      // Execute the actual browser bootstrap in jsdom, without launching a browser.
      window.eval(script);
      expect(document.documentElement.dataset.theme).toBe(
        selectTheme(saved, dark),
      );
    },
  );
});
