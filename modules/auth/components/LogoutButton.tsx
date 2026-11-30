"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/context";

interface LogoutButtonProps {
  iconOnly?: boolean;
}

export function LogoutButton({ iconOnly = false }: LogoutButtonProps) {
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
        className="text-zinc-500 hover:text-zinc-900"
      >
        <LogOut className="h-4 w-4" />
      </Button>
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
