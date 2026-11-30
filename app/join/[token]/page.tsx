import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppError } from "@/lib/errors";
import { getServerLocale } from "@/lib/i18n/server";
import { createTranslator } from "@/lib/i18n/types";
import { requirePageUser } from "@/modules/auth/auth.service";
import { joinWorkspaceByShareToken } from "@/modules/workspaces/workspaces.service";

export const metadata: Metadata = {
  title: "Join Canvas",
};

interface JoinPageProps {
  params: Promise<{ token: string }>;
}

async function JoinWorkspaceGate({ params }: JoinPageProps) {
  const [{ token }, locale] = await Promise.all([params, getServerLocale()]);
  const t = createTranslator(locale);
  const user = await requirePageUser(`/join/${token}`);

  let workspaceId: string | null = null;
  let errorMessage: string | null = null;

  try {
    const joined = await joinWorkspaceByShareToken(token, user.id);
    workspaceId = joined.workspaceId;
  } catch (error) {
    errorMessage =
      error instanceof AppError
        ? error.message
        : t(
            "Invalid Share Link or the canvas has been deleted.",
            "Share Link tidak valid atau kanvas sudah dihapus.",
          );
  }

  if (workspaceId) {
    return redirect(`/workspace/${workspaceId}`);
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-zinc-50 px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm">
        <h1 className="text-xl font-semibold text-zinc-900">
          {t("Unable to Join Canvas", "Tidak Dapat Bergabung ke Kanvas")}
        </h1>
        <p className="mt-2 text-sm text-zinc-600">{errorMessage}</p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
        >
          {t("Back to Dashboard", "Kembali ke Dashboard")}
        </Link>
      </div>
    </main>
  );
}

export default function JoinWorkspacePage({ params }: JoinPageProps) {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center bg-zinc-50 text-sm text-zinc-500">
          Connecting to group canvas...
        </main>
      }
    >
      <JoinWorkspaceGate params={params} />
    </Suspense>
  );
}
