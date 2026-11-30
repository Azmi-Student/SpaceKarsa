import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { sanitizeCallbackUrl } from "@/lib/auth-session";
import {
  getCurrentUser,
  isGoogleOAuthConfigured,
} from "@/modules/auth/auth.service";
import { LoginCard } from "@/modules/auth/components/LoginCard";

export const metadata: Metadata = {
  title: "Sign Up",
};

interface RegisterPageProps {
  searchParams: Promise<{
    callbackUrl?: string | string[];
  }>;
}

async function RegisterGate({ searchParams }: RegisterPageProps) {
  const params = await searchParams;
  const rawCallback = Array.isArray(params.callbackUrl)
    ? params.callbackUrl[0]
    : params.callbackUrl;

  const callbackUrl = sanitizeCallbackUrl(rawCallback);
  const user = await getCurrentUser();
  if (user) {
    redirect(callbackUrl);
  }

  const googleEnabled = isGoogleOAuthConfigured();

  return (
    <LoginCard
      key="register"
      callbackUrl={callbackUrl}
      googleEnabled={googleEnabled}
      initialMode="register"
    />
  );
}

function RegisterSkeleton() {
  return (
    <div className="grid min-h-dvh w-full bg-white lg:grid-cols-2">
      <div className="hidden animate-pulse bg-sky-100/70 lg:block" />
      <div className="flex items-center justify-center p-8 sm:p-12">
        <div className="h-[440px] w-full max-w-[360px] animate-pulse rounded-2xl bg-zinc-100" />
      </div>
    </div>
  );
}

export default function RegisterPage({ searchParams }: RegisterPageProps) {
  return (
    <main className="min-h-dvh w-full bg-white">
      <Suspense fallback={<RegisterSkeleton />}>
        <RegisterGate searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
