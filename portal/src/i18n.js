/** UI dictionaries are selected once at startup; changing locale reloads the retained views. */
import * as es from './i18n-es.js';
import * as en from './i18n-en.js';
import { intlLocale, locale } from './locale.js';
import { region } from './region.js';

export const dictionaries = Object.freeze({ es, en });
export const { t, ui } = dictionaries[locale];
export const RESOLUTIONS = Object.freeze(Object.keys(t.resolutions));
export const STATUSES = Object.freeze(Object.keys(t.statuses));

const dateFormatter = new Intl.DateTimeFormat(intlLocale, {
  dateStyle: 'medium',
  timeStyle: 'short',
  hour12: false,
  timeZone: region.timeZone,
});

/** @param {string} value */
export function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? t.unknownDate
    : dateFormatter.format(date);
}

const dayFormatter = new Intl.DateTimeFormat(intlLocale, {
  dateStyle: 'medium',
  timeZone: region.timeZone,
});
/** Date without the time, for deadlines. @param {string} value */
export function formatDay(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? t.unknownDate
    : dayFormatter.format(date);
}

/** Localized action guidance; API-provided content stays verbatim. @param {object} error */
export function staffError(error) {
  return (
    {
      401: ui.unauthorized,
      403: ui.forbidden,
      423: ui.locked,
      429: ui.rateLimited,
      409: ui.conflict,
      503: ui.unavailable,
    }[error.status] ??
    error.error?.message ??
    t.networkError
  );
}
