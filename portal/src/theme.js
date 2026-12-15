export const THEME_KEY = 'aldia-theme';
export const THEMES = Object.freeze(['system', 'light', 'dark']);

export function selectTheme(saved, prefersDark) {
  return saved === 'light' || saved === 'dark'
    ? saved
    : prefersDark
      ? 'dark'
      : 'light';
}

export function readTheme() {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    return THEMES.includes(saved) ? saved : 'system';
  } catch {
    return 'system';
  }
}

/** Apply immediately, following OS changes only while System is selected. */
export function watchTheme(onChange = () => {}) {
  const media = window.matchMedia?.('(prefers-color-scheme: dark)');
  let preference = readTheme();
  const apply = () => {
    const theme = selectTheme(preference, media?.matches);
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#12181D' : '#FFFFFF');
    onChange(preference);
  };
  const sync = () => {
    preference = readTheme();
    apply();
  };
  const storage = (event) => {
    if (event.key === THEME_KEY || event.key === null) sync();
  };
  // Paper is white: print in the light theme, then restore (UI audit A12).
  const beforePrint = () => {
    document.documentElement.dataset.theme = 'light';
  };
  media?.addEventListener('change', apply);
  window.addEventListener('beforeprint', beforePrint);
  window.addEventListener('afterprint', apply);
  window.addEventListener('storage', storage);
  window.addEventListener('aldia-theme-change', sync);
  apply();
  return () => {
    media?.removeEventListener('change', apply);
    window.removeEventListener('beforeprint', beforePrint);
    window.removeEventListener('afterprint', apply);
    window.removeEventListener('storage', storage);
    window.removeEventListener('aldia-theme-change', sync);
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
