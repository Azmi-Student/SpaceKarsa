import { redirect } from "next/navigation";
import { Suspense } from "react";
import { sanitizeCallbackUrl } from "@/lib/auth-session";

interface RegisterPageProps {
  searchParams: Promise<{
    callbackUrl?: string | string[];
  }>;
}

async function RegisterRedirect({ searchParams }: RegisterPageProps) {
  const params = await searchParams;
  const rawCallback = Array.isArray(params.callbackUrl)
    ? params.callbackUrl[0]
    : params.callbackUrl;
  const callbackUrl = sanitizeCallbackUrl(rawCallback, "");

  const query = new URLSearchParams({ mode: "register" });
  if (callbackUrl) {
    query.set("callbackUrl", callbackUrl);
  }

  return redirect(`/login?${query.toString()}`);
}

export default function RegisterPage({ searchParams }: RegisterPageProps) {
  return (
    <Suspense fallback={null}>
      <RegisterRedirect searchParams={searchParams} />
    </Suspense>
  );
}
