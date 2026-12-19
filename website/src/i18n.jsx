// Small, dependency-free translation layer — Codex, 2026-12-03.
import { createContext, useContext, useEffect, useState } from 'react';
import es from './i18n/es.js';
import en from './i18n/en.js';
import { useSite } from './sites.js';

export const languageStorageKey = 'aldia-language';
function initialLanguage() {
  const requested = new URLSearchParams(window.location.search).get('idioma');
  if (requested === 'es' || requested === 'en') return requested;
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
    const url = new URL(window.location.href);
    if (
      url.searchParams.has('idioma') &&
      url.searchParams.get('idioma') !== language
    ) {
      url.searchParams.set('idioma', language);
      window.history.replaceState(null, '', url);
    }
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
  function t(key, values = {}, regional = true) {
    let value = (context.language === 'en' ? en[key] : es[key]) ?? key;
    if (context.language === 'es' && regional) {
      const plurals = {
        banqueta: 'banquetas',
        tragante: 'tragantes',
        bache: 'baches',
        colonia: 'colonias',
        zona: 'zonas',
        rampa: 'rampas',
        grafiti: 'grafitis',
        lámpara: 'lámparas',
      };
      for (const [word, local] of Object.entries(site.vocabulary).filter(
        ([, local]) => typeof local === 'string',
      )) {
        const plural = site.vocabulary.plurals[word] ?? `${local}s`;
        value = value.replace(
          new RegExp(
            `(?<![\\p{L}])(${plurals[word]}|${word})(?![\\p{L}])`,
            'giu',
          ),
          (match) => {
            const result =
              match.toLowerCase() === plurals[word] ? plural : local;
            return match[0] === match[0].toUpperCase()
              ? result[0].toUpperCase() + result.slice(1)
              : result;
          },
        );
      }
    }
    const forms =
      context.language === 'es'
        ? {
            placeOf: site.vocabulary.place.ofArticle,
            placeTo: site.vocabulary.place.toArticle,
            placeIndefinite: site.vocabulary.place.indefinite,
            government: site.vocabulary.government.singular,
            governmentPlural: site.vocabulary.government.plural,
            governments: site.vocabulary.government.plural.toLowerCase(),
          }
        : {};
    return value.replace(
      /\{(\w+)\}/g,
      (match, name) => values[name] ?? forms[name] ?? match,
    );
  }
  return { ...context, t };
}
