"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  type Locale,
} from "./types";

interface I18nContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  syncLocale: (serverLocale: Locale) => void;
  t: (en: string, id: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
  syncLocale: () => {},
  t: (en) => en,
});

interface I18nProviderProps {
  initialLocale?: Locale;
  children: ReactNode;
}

export function I18nProvider({
  initialLocale = DEFAULT_LOCALE,
  children,
}: I18nProviderProps) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  const syncLocale = useCallback((serverLocale: Locale) => {
    setLocaleState((prev) => (prev === serverLocale ? prev : serverLocale));
    if (typeof document !== "undefined") {
      document.documentElement.lang = serverLocale;
    }
  }, []);

  const setLocale = useCallback(
    (next: Locale) => {
      if (next === locale) return;
      setLocaleState(next);
      document.cookie = `${LOCALE_COOKIE_NAME}=${next}; path=/; max-age=31536000; samesite=lax`;
      document.documentElement.lang = next;
      router.refresh();
    },
    [locale, router],
  );

  const t = useCallback(
    (en: string, id: string) => (locale === "id" ? id : en),
    [locale],
  );

  const value = useMemo(
    () => ({ locale, setLocale, syncLocale, t }),
    [locale, setLocale, syncLocale, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
