import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppError } from "@/lib/errors";
import { requirePageUser } from "@/modules/auth/auth.service";
import { joinWorkspaceByShareToken } from "@/modules/workspaces/workspaces.service";

export const metadata: Metadata = {
  title: "Bergabung ke Kanvas",
};

interface JoinPageProps {
  params: Promise<{ token: string }>;
}

async function JoinWorkspaceGate({ params }: JoinPageProps) {
  const { token } = await params;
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
        : "Share Link tidak valid atau kanvas sudah dihapus.";
  }

  if (workspaceId) {
    return redirect(`/workspace/${workspaceId}`);
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-zinc-50 px-4 py-16 dark:bg-zinc-950">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
          Tidak Dapat Bergabung ke Kanvas
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          {errorMessage}
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
        >
          Kembali ke Dashboard
        </Link>
      </div>
    </main>
  );
}

export default function JoinWorkspacePage({ params }: JoinPageProps) {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center bg-zinc-50 text-sm text-zinc-500 dark:bg-zinc-950">
          Menghubungkan ke kanvas kelompok...
        </main>
      }
    >
      <JoinWorkspaceGate params={params} />
    </Suspense>
  );
}
