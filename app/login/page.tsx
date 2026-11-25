import { redirect } from "next/navigation";
import { Suspense } from "react";
import { sanitizeCallbackUrl } from "@/lib/auth-session";
import {
  getCurrentUser,
  isGoogleOAuthConfigured,
} from "@/modules/auth/auth.service";
import { LoginCard } from "@/modules/auth/components/LoginCard";

interface LoginPageProps {
  searchParams: Promise<{
    callbackUrl?: string | string[];
    mode?: string | string[];
  }>;
}

async function LoginGate({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const rawCallback = Array.isArray(params.callbackUrl)
    ? params.callbackUrl[0]
    : params.callbackUrl;
  const rawMode = Array.isArray(params.mode) ? params.mode[0] : params.mode;

  const callbackUrl = sanitizeCallbackUrl(rawCallback);
  const initialMode = rawMode === "register" ? "register" : "login";

  const user = await getCurrentUser();
  if (user) {
    redirect(callbackUrl);
  }

  const googleEnabled = isGoogleOAuthConfigured();

  return (
    <LoginCard
      callbackUrl={callbackUrl}
      googleEnabled={googleEnabled}
      initialMode={initialMode}
    />
  );
}

function LoginSkeleton() {
  return (
    <div className="grid min-h-screen w-full bg-white lg:grid-cols-2">
      <div className="flex items-center justify-center p-8 sm:p-12">
        <div className="h-[400px] w-full max-w-[360px] animate-pulse rounded-2xl bg-zinc-100" />
      </div>
      <div className="hidden animate-pulse bg-sky-100/70 lg:block" />
    </div>
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <main className="min-h-screen w-full bg-white">
      <Suspense fallback={<LoginSkeleton />}>
        <LoginGate searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
