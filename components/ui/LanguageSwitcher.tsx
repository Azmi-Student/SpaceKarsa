"use client";

import { useI18n } from "@/lib/i18n/context";
import type { Locale } from "@/lib/i18n/types";

interface LanguageSwitcherProps {
  compact?: boolean;
  className?: string;
}

const OPTIONS: ReadonlyArray<{ id: Locale; label: string; title: string }> = [
  { id: "en", label: "EN", title: "Switch to English" },
  { id: "id", label: "ID", title: "Ganti ke Bahasa Indonesia" },
];

export function LanguageSwitcher({
  compact = false,
  className = "",
}: LanguageSwitcherProps) {
  const { locale, setLocale } = useI18n();

  return (
    <div
      role="group"
      aria-label="Language"
      className={`inline-flex items-center rounded-lg border border-zinc-200/80 bg-zinc-200/60 p-0.5 ${className}`}
    >
      {OPTIONS.map((opt) => {
        const active = locale === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => setLocale(opt.id)}
            title={opt.title}
            aria-pressed={active}
            className={`cursor-pointer rounded-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600/30 ${
              compact
                ? "px-2 py-0.5 text-[11px]"
                : "px-2.5 py-1 text-xs"
            } ${
              active
                ? "bg-white font-semibold text-zinc-900 shadow-2xs ring-1 ring-zinc-200/90"
                : "font-medium text-zinc-500 hover:text-zinc-900"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
