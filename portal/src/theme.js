export const THEME_KEY = 'aldia-theme';
export const THEMES = Object.freeze(['light', 'dark']);

/** Light unless the person chose dark; an old "system" value counts as light. */
export function selectTheme(saved) {
  return saved === 'dark' ? 'dark' : 'light';
}

export function readTheme() {
  try {
    return selectTheme(window.localStorage.getItem(THEME_KEY));
  } catch {
    return 'light';
  }
}

/** Apply now and whenever this or another tab changes the preference. */
export function watchTheme(onChange = () => {}) {
  const apply = () => {
    const theme = readTheme();
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#12181D' : '#FFFFFF');
    onChange(theme);
  };
  const storage = (event) => {
    if (event.key === THEME_KEY || event.key === null) apply();
  };
  // Paper is white: print in the light theme, then restore (UI audit A12).
  const beforePrint = () => {
    document.documentElement.dataset.theme = 'light';
  };
  window.addEventListener('beforeprint', beforePrint);
  window.addEventListener('afterprint', apply);
  window.addEventListener('storage', storage);
  window.addEventListener('aldia-theme-change', apply);
  apply();
  return () => {
    window.removeEventListener('beforeprint', beforePrint);
    window.removeEventListener('afterprint', apply);
    window.removeEventListener('storage', storage);
    window.removeEventListener('aldia-theme-change', apply);
  };
}

export function saveTheme(value) {
  if (!THEMES.includes(value)) return false;
  try {
    window.localStorage.setItem(THEME_KEY, value);
  } catch {
    return false;
  }
  window.dispatchEvent(new window.Event('aldia-theme-change'));
  return true;
}
