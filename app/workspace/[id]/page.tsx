import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppError } from "@/lib/errors";
import { getServerLocale } from "@/lib/i18n/server";
import { createTranslator } from "@/lib/i18n/types";
import { requirePageUser } from "@/modules/auth/auth.service";
import { listWorkspaceCanvasElements } from "@/modules/canvas/canvas.service";
import { InfiniteCanvasStage } from "@/modules/canvas/components/InfiniteCanvasStage";
import { listWorkspaceTaskCards } from "@/modules/tasks/tasks.service";
import {
  getWorkspaceForUser,
  listWorkspaceMembersForUser,
} from "@/modules/workspaces/workspaces.service";

export const metadata: Metadata = {
  title: "Canvas",
};

interface WorkspacePageProps {
  params: Promise<{ id: string }>;
}

async function WorkspaceContent({ params }: WorkspacePageProps) {
  const locale = await getServerLocale();
  const t = createTranslator(locale);
  const { id } = await params;
  const user = await requirePageUser(`/workspace/${id}`);

  let workspace = null;
  let initialElements = null;
  let initialTaskCards = null;
  let workspaceMembers = null;
  let errorMessage: string | null = null;

  try {
    const [loadedWorkspace, loadedElements, loadedTaskCards, loadedMembers] =
      await Promise.all([
        getWorkspaceForUser(id, user.id),
        listWorkspaceCanvasElements(id, user.id),
        listWorkspaceTaskCards(id, user.id),
        listWorkspaceMembersForUser(id, user.id),
      ]);
    workspace = loadedWorkspace;
    initialElements = loadedElements;
    initialTaskCards = loadedTaskCards;
    workspaceMembers = loadedMembers;
  } catch (error) {
    errorMessage =
      error instanceof AppError
        ? error.message
        : t(
            "Canvas not found or you do not have access.",
            "Kanvas tidak ditemukan atau kamu tidak memiliki akses.",
          );
  }

  if (
    !workspace ||
    !initialElements ||
    !initialTaskCards ||
    !workspaceMembers
  ) {
    return (
      <main className="flex min-h-dvh flex-1 flex-col items-center justify-center bg-white px-4 py-16">
        <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 text-center">
          <h1 className="text-lg font-semibold text-zinc-900">
            {t("Canvas Unavailable", "Kanvas Tidak Tersedia")}
          </h1>
          <p className="mt-2 text-sm text-zinc-600">{errorMessage}</p>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t("Back to Dashboard", "Kembali ke Dashboard")}</span>
          </Link>
        </div>
      </main>
    );
  }

  return (
    <InfiniteCanvasStage
      key={`${workspace.id}:${user.id}`}
      workspace={workspace}
      user={user}
      members={workspaceMembers}
      initialElements={initialElements}
      initialTaskCards={initialTaskCards}
    />
  );
}

export default function WorkspacePage({ params }: WorkspacePageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex h-dvh items-center justify-center bg-zinc-50 text-sm text-zinc-500">
          Loading canvas workspace...
        </div>
      }
    >
      <WorkspaceContent params={params} />
    </Suspense>
  );
}
