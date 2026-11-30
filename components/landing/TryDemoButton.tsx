"use client";

import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/context";

interface TryDemoButtonProps {
  label?: string;
  size?: "md" | "lg";
  className?: string;
}

interface GuestResponse {
  ok: boolean;
  data?: {
    redirectTo: string;
  };
}

export function TryDemoButton({
  label,
  size = "lg",
  className = "",
}: TryDemoButtonProps) {
  const { t } = useI18n();
  const [isLoading, setIsLoading] = useState(false);

  const buttonLabel = label ?? t("Try Demo Mode", "Coba Mode Demo");

  async function handleTryDemo() {
    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/guest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ callbackUrl: "/dashboard" }),
      });

      const body = (await response.json()) as GuestResponse;

      if (response.ok && body.ok && body.data?.redirectTo) {
        window.location.assign(
          new URL(body.data.redirectTo, window.location.origin).toString(),
        );
        return;
      }

      window.location.assign(
        new URL("/login", window.location.origin).toString(),
      );
    } catch {
      window.location.assign(
        new URL("/login", window.location.origin).toString(),
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Button
      variant="primary"
      size={size}
      onClick={handleTryDemo}
      disabled={isLoading}
      className={className}
    >
      <span>
        {isLoading ? t("Preparing canvas...", "Menyiapkan kanvas...") : buttonLabel}
      </span>
      <ArrowRight className="h-4 w-4" />
    </Button>
  );
}
