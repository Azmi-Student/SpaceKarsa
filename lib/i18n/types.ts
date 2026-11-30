export type Locale = "en" | "id";

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE_NAME = "spacekarsa_lang";

export function normalizeLocale(raw: string | null | undefined): Locale {
  return raw === "id" ? "id" : "en";
}

export function pickLocaleText(
  locale: Locale,
  en: string,
  id: string,
): string {
  return locale === "id" ? id : en;
}

export function createTranslator(locale: Locale) {
  return (en: string, id: string): string => (locale === "id" ? id : en);
}
