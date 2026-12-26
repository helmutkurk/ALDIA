import { region } from './region.js';

export const LOCALE_KEY = 'aldia-locale';
export const LOCALES = Object.freeze(['es', 'en']);

/** Unsupported browser languages fall back to Spanish; invalid saved values are ignored. */
export function selectLocale(saved, browserLanguage) {
  if (LOCALES.includes(saved)) return saved;
  const language = String(browserLanguage ?? '')
    .toLowerCase()
    .split(/[-_]/)[0];
  return LOCALES.includes(language) ? language : 'es';
}

export function readLocale() {
  let saved;
  try {
    saved = window.localStorage.getItem(LOCALE_KEY);
  } catch {
    // Storage can be unavailable in private or embedded browsing.
  }
  return selectLocale(
    saved,
    typeof window === 'undefined' ? '' : window.navigator.language,
  );
}

export const locale = readLocale();
export const intlLocale = locale === 'es' ? region.intl : 'en-US';

/** Reload is necessary for module-level copy and retained, cancellable route views.
 * The current hash retains the route, map area and filters. */
export function saveLocale(value) {
  if (!LOCALES.includes(value)) return false;
  try {
    window.localStorage.setItem(LOCALE_KEY, value);
  } catch {
    return false;
  }
  return true;
}

export const formatNumber = new Intl.NumberFormat(intlLocale, {
  maximumFractionDigits: 1,
}).format;

export const formatCoordinate = new Intl.NumberFormat(intlLocale, {
  maximumFractionDigits: 6,
  useGrouping: false,
}).format;
