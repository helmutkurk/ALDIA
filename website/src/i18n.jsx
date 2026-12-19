// Small, dependency-free translation layer — Codex, 2026-12-03.
import { createContext, useContext, useEffect, useState } from 'react';
import es from './i18n/es.js';
import en from './i18n/en.js';
import { useSite } from './sites.js';

export const languageStorageKey = 'aldia-language';
function initialLanguage() {
  try {
    const saved = window.localStorage.getItem(languageStorageKey);
    if (saved === 'en' || saved === 'es') return saved;
  } catch {
    /* Storage can be unavailable in private or restricted contexts. */
  }
  return window.navigator.language?.toLowerCase().startsWith('en')
    ? 'en'
    : 'es';
}
const LanguageContext = createContext({
  language: 'es',
  setLanguage: () => {},
});
export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(initialLanguage);
  useEffect(() => {
    document.documentElement.lang = language;
    try {
      window.localStorage.setItem(languageStorageKey, language);
    } catch {
      /* Keep the switch usable without storage. */
    }
  }, [language]);
  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}
export function useT() {
  const context = useContext(LanguageContext);
  const site = useSite();
  function t(key, values = {}) {
    let value = (context.language === 'en' ? en[key] : es[key]) ?? key;
    if (context.language === 'es') {
      value = value
        .replace(
          /banquetas/g,
          `${site.vocabulary.banqueta === 'andén' ? 'andenes' : `${site.vocabulary.banqueta}s`}`,
        )
        .replace(/tragantes/g, `${site.vocabulary.tragante}s`)
        .replace(/banqueta\b/g, site.vocabulary.banqueta)
        .replace(/tragante\b/g, site.vocabulary.tragante)
        .replace(/colonias?\b/g, (word) =>
          site.vocabulary.colonia
            ? `${site.vocabulary.colonia}${word.endsWith('s') ? 's' : ''}`
            : word,
        );
    }
    return value.replace(/\{(\w+)\}/g, (match, name) => values[name] ?? match);
  }
  return { ...context, t };
}
