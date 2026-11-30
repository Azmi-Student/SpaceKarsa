"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/context";

interface LogoutButtonProps {
  iconOnly?: boolean;
  variant?: "default" | "sidebar";
}

export function LogoutButton({
  iconOnly = false,
  variant = "default",
}: LogoutButtonProps) {
  const { t } = useI18n();
  const [isLoading, setIsLoading] = useState(false);

  async function handleLogout() {
    setIsLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      window.location.assign(
        new URL("/login", window.location.origin).toString(),
      );
    } finally {
      setIsLoading(false);
    }
  }

  if (iconOnly) {
    return (
      <Button
        variant="ghost"
        size="icon"
        onClick={handleLogout}
        disabled={isLoading}
        title={t("Sign out", "Keluar")}
        aria-label={t("Sign out of account", "Keluar dari akun")}
        className="text-zinc-500 hover:bg-red-50 hover:text-red-600"
      >
        <LogOut className="h-4 w-4" />
      </Button>
    );
  }

  if (variant === "sidebar") {
    return (
      <button
        type="button"
        onClick={handleLogout}
        disabled={isLoading}
        className="flex h-8 w-full cursor-pointer items-center gap-2 rounded-lg px-2 text-xs font-medium text-zinc-600 transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/25 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <LogOut className="h-3.5 w-3.5 shrink-0" />
        <span>
          {isLoading
            ? t("Signing out...", "Keluar...")
            : t("Sign out", "Keluar")}
        </span>
      </button>
    );
  }

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={handleLogout}
      disabled={isLoading}
    >
      <LogOut className="h-3.5 w-3.5" />
      <span>
        {isLoading ? t("Signing out...", "Keluar...") : t("Sign out", "Keluar")}
      </span>
    </Button>
  );
}
