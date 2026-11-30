"use client";

import { Check, Link2, Lock } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/context";

interface ShareLinkButtonProps {
  shareToken: string;
  compact?: boolean;
  disabled?: boolean;
}

export function ShareLinkButton({
  shareToken,
  compact = false,
  disabled = false,
}: ShareLinkButtonProps) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

  if (disabled) {
    return (
      <span
        title={t(
          "Share Link access is restricted by the owner",
          "Akses Share Link dibatasi oleh pemilik kanvas",
        )}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium text-zinc-400"
      >
        <Lock className="h-3.5 w-3.5" />
        <span>{t("Restricted", "Dibatasi")}</span>
      </span>
    );
  }

  async function handleCopy() {
    const url = `${window.location.origin}/join/${shareToken}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(
        t("Copy collaboration Share Link:", "Salin Share Link kolaborasi:"),
        url,
      );
    }
  }

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={handleCopy}
      title={t("Copy collaboration Share Link", "Salin Share Link kolaborasi")}
      className={
        copied
          ? "border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-50"
          : compact
            ? "h-8 px-2.5 text-zinc-600"
            : "h-9 px-3 text-zinc-700"
      }
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5" />
          <span>{t("Copied", "Tersalin")}</span>
        </>
      ) : (
        <>
          <Link2 className="h-3.5 w-3.5" />
          {compact ? (
            <span>{t("Share", "Bagikan")}</span>
          ) : (
            <>
              <span className="sm:hidden">{t("Share", "Bagikan")}</span>
              <span className="hidden sm:inline">
                {t("Copy Share Link", "Salin Share Link")}
              </span>
            </>
          )}
        </>
      )}
    </Button>
  );
}
