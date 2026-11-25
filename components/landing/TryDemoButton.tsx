"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";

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
  label = "Coba Mode Demo",
  size = "lg",
  className = "",
}: TryDemoButtonProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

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
        router.push(body.data.redirectTo);
        router.refresh();
        return;
      }

      router.push("/login");
    } catch {
      router.push("/login");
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
      <span>{isLoading ? "Menyiapkan kanvas..." : label}</span>
      <ArrowRight className="h-4 w-4" />
    </Button>
  );
}
