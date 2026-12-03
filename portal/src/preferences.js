import { element } from './dom.js';
import { ui } from './i18n.js';
import { locale, saveLocale } from './locale.js';
import { THEMES, saveTheme, watchTheme } from './theme.js';

/** Shared by the shell and sign-in screen; changing language preserves the URL hash. */
export function createPreferences({
  reload = () => window.location.reload(),
} = {}) {
  const root = element('div', 'preferences');
  const label = element('label', 'preference-theme', ui.theme);
  const theme = element('select');
  for (const value of THEMES) {
    const option = element('option', '', ui.themes[value]);
    option.value = value;
    theme.append(option);
  }
  label.append(theme);
  const error = element('p', 'preference-error');
  error.setAttribute('role', 'status');
  const stop = watchTheme((preference) => {
    theme.value = preference;
  });
  theme.addEventListener('change', () => {
    error.textContent = saveTheme(theme.value) ? '' : ui.preferenceError;
  });
  const languages = element('div', 'preference-language');
  languages.setAttribute('role', 'group');
  languages.setAttribute('aria-label', ui.language);
  for (const value of ['es', 'en']) {
    const button = element('button', '', value.toUpperCase());
    button.type = 'button';
    button.lang = value;
    button.setAttribute('aria-label', value === 'es' ? 'Español' : 'English');
    button.setAttribute('aria-pressed', String(locale === value));
    button.addEventListener('click', () => {
      if (value === locale) return;
      if (saveLocale(value)) reload();
      else error.textContent = ui.preferenceError;
    });
    languages.append(button);
  }
  root.append(label, languages, error);
  return { root, destroy: stop };
}
