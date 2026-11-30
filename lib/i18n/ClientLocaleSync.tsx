"use client";

import { useEffect } from "react";
import { useI18n } from "./context";
import type { Locale } from "./types";

export function ClientLocaleSync({ serverLocale }: { serverLocale: Locale }) {
  const { syncLocale } = useI18n();

  useEffect(() => {
    syncLocale(serverLocale);
  }, [serverLocale, syncLocale]);

  return null;
}
