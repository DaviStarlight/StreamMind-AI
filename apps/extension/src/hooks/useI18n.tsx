import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { type Locale, type TranslationKey, t as translate, detectLocale } from '../lib/i18n';

const STORAGE_KEY = 'streammind_locale';

interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

/**
 * Load persisted locale from storage.
 */
async function loadLocale(): Promise<Locale | null> {
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    return (result[STORAGE_KEY] as Locale) ?? null;
  }
  return (localStorage.getItem(STORAGE_KEY) as Locale) ?? null;
}

/**
 * Persist locale to storage.
 */
async function saveLocale(locale: Locale): Promise<void> {
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    await chrome.storage.local.set({ [STORAGE_KEY]: locale });
  } else {
    localStorage.setItem(STORAGE_KEY, locale);
  }
}

/**
 * Provider that supplies i18n context to the entire app.
 */
export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(detectLocale());
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadLocale().then((saved) => {
      if (saved) setLocaleState(saved);
      setReady(true);
    });
  }, []);

  const setLocale = useCallback((newLocale: Locale) => {
    setLocaleState(newLocale);
    saveLocale(newLocale);
  }, []);

  const t = useCallback(
    (key: TranslationKey) => translate(locale, key),
    [locale],
  );

  if (!ready) return null;

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

/**
 * Hook to access translations and locale.
 *
 * Usage:
 *   const { t, locale, setLocale } = useI18n();
 *   <p>{t('search.placeholder')}</p>
 */
export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within <I18nProvider>');
  return ctx;
}
