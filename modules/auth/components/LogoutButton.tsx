"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";

interface LogoutButtonProps {
  iconOnly?: boolean;
}

export function LogoutButton({ iconOnly = false }: LogoutButtonProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  async function handleLogout() {
    setIsLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setIsLoading(false);
    }
  }

  if (iconOnly) {
    return (
      <Button
        variant="ghost"
        size="sm"
        onClick={handleLogout}
        disabled={isLoading}
        title="Keluar"
        aria-label="Keluar dari akun"
        className="h-8 w-8 shrink-0 p-0 text-zinc-500 hover:text-zinc-900"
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
      <span>{isLoading ? "Keluar..." : "Keluar"}</span>
    </Button>
  );
}
