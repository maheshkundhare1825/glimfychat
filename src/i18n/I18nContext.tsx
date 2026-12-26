import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { translations, type Locale, type TranslationSet } from './translations';

interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  applyAccountLocale: (next: Locale) => void;
  restoreGuestLocale: () => void;
  t: TranslationSet;
}

const STORAGE_KEY = 'glimfychat_locale';
const DEFAULT_GUEST_LOCALE: Locale = 'en';
const I18nContext = createContext<I18nContextValue | null>(null);

function isSupportedLocale(value: string | null | undefined): value is Locale {
  return Boolean(value && value in translations);
}

function readStoredGuestLocale(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isSupportedLocale(saved)) return saved;
  } catch {
    // Ignore storage access restrictions
  }
  return DEFAULT_GUEST_LOCALE;
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const initialGuestLocale = readStoredGuestLocale();
  const [locale, setLocaleState] = useState<Locale>(initialGuestLocale);
  const guestLocaleRef = useRef<Locale>(initialGuestLocale);
  const isAccountLocaleActiveRef = useRef<boolean>(false);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    if (!isSupportedLocale(next)) return;
    if (!isAccountLocaleActiveRef.current) {
      guestLocaleRef.current = next;
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage access restrictions
      }
    }
    setLocaleState((prev) => (prev === next ? prev : next));
  }, []);

  const applyAccountLocale = useCallback((next: Locale) => {
    if (!isSupportedLocale(next)) return;
    isAccountLocaleActiveRef.current = true;
    setLocaleState((prev) => (prev === next ? prev : next));
  }, []);

  const restoreGuestLocale = useCallback(() => {
    isAccountLocaleActiveRef.current = false;
    const guestLocale = readStoredGuestLocale();
    guestLocaleRef.current = guestLocale;
    setLocaleState((prev) => (prev === guestLocale ? prev : guestLocale));
  }, []);

  return (
    <I18nContext.Provider
      value={{
        locale,
        setLocale,
        applyAccountLocale,
        restoreGuestLocale,
        t: translations[locale],
      }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider');
  }
  return ctx;
}
