"use client";

import { Check, Link2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";

interface ShareLinkButtonProps {
  shareToken: string;
  compact?: boolean;
}

export function ShareLinkButton({
  shareToken,
  compact = false,
}: ShareLinkButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const url = `${window.location.origin}/join/${shareToken}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Salin Share Link kolaborasi:", url);
    }
  }

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={handleCopy}
      title="Salin Share Link kolaborasi"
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
          <span>Tersalin</span>
        </>
      ) : (
        <>
          <Link2 className="h-3.5 w-3.5" />
          {compact ? (
            <span>Share</span>
          ) : (
            <>
              <span className="sm:hidden">Share</span>
              <span className="hidden sm:inline">Salin Share Link</span>
            </>
          )}
        </>
      )}
    </Button>
  );
}
