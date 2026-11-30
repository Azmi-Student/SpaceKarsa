import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { sanitizeCallbackUrl } from "@/lib/auth-session";
import { getServerLocale } from "@/lib/i18n/server";
import { createTranslator } from "@/lib/i18n/types";
import {
  getCurrentUser,
  isGoogleOAuthConfigured,
} from "@/modules/auth/auth.service";
import { LoginCard } from "@/modules/auth/components/LoginCard";

export const metadata: Metadata = {
  title: "Sign In",
};

interface LoginPageProps {
  searchParams: Promise<{
    callbackUrl?: string | string[];
    mode?: string | string[];
    error?: string | string[];
  }>;
}

async function LoginGate({ searchParams }: LoginPageProps) {
  const [params, locale] = await Promise.all([searchParams, getServerLocale()]);
  const t = createTranslator(locale);

  const oauthErrorMessages: Record<string, string> = {
    google_not_configured: t(
      "Google OAuth is not configured on the server (.env AUTH_GOOGLE_ID & AUTH_GOOGLE_SECRET).",
      "Google OAuth belum dikonfigurasi di server (.env AUTH_GOOGLE_ID & AUTH_GOOGLE_SECRET).",
    ),
    google_cancelled: t(
      "Google sign-in was cancelled.",
      "Login dengan Google dibatalkan.",
    ),
    google_state_mismatch: t(
      "Google authorization session expired. Please try signing in again.",
      "Sesi otorisasi Google sudah kedaluwarsa. Silakan coba masuk lagi.",
    ),
    google_failed: t(
      "Failed to sign in with Google. Check Redirect URI settings or try again.",
      "Gagal masuk dengan akun Google. Periksa konfigurasi Redirect URI atau coba lagi.",
    ),
  };

  const rawCallback = Array.isArray(params.callbackUrl)
    ? params.callbackUrl[0]
    : params.callbackUrl;
  const rawMode = Array.isArray(params.mode) ? params.mode[0] : params.mode;
  const rawError = Array.isArray(params.error) ? params.error[0] : params.error;

  const callbackUrl = sanitizeCallbackUrl(rawCallback);
  const initialMode = rawMode === "register" ? "register" : "login";
  const initialError = rawError ? (oauthErrorMessages[rawError] ?? null) : null;

  const user = await getCurrentUser();
  if (user) {
    redirect(callbackUrl);
  }

  const googleEnabled = isGoogleOAuthConfigured();

  return (
    <LoginCard
      key={initialMode}
      callbackUrl={callbackUrl}
      googleEnabled={googleEnabled}
      initialMode={initialMode}
      initialError={initialError}
    />
  );
}

function LoginSkeleton() {
  return (
    <div className="grid min-h-dvh w-full bg-white lg:grid-cols-2">
      <div className="flex items-center justify-center p-8 sm:p-12">
        <div className="h-[400px] w-full max-w-[360px] animate-pulse rounded-2xl bg-zinc-100" />
      </div>
      <div className="hidden animate-pulse bg-sky-100/70 lg:block" />
    </div>
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <main className="min-h-dvh w-full bg-white">
      <Suspense fallback={<LoginSkeleton />}>
        <LoginGate searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
