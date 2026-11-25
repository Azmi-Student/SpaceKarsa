"use client";

import {
  Check,
  CheckSquare,
  FileText,
  Pencil,
  Trash2,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { formatRelativeTime } from "@/lib/format";
import type { WorkspaceSummary } from "../workspaces.schema";
import { ShareLinkButton } from "./ShareLinkButton";

interface WorkspaceCardProps {
  workspace: WorkspaceSummary;
  onRename: (id: string, title: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function WorkspaceCard({
  workspace,
  onRename,
  onDelete,
}: WorkspaceCardProps) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [draftTitle, setDraftTitle] = useState(workspace.title);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  const isCreator = workspace.accessRole === "creator";

  async function handleRenameSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = draftTitle.trim();
    if (!trimmed || trimmed === workspace.title) {
      setIsRenaming(false);
      setDraftTitle(workspace.title);
      return;
    }

    setIsBusy(true);
    try {
      await onRename(workspace.id, trimmed);
      setIsRenaming(false);
    } finally {
      setIsBusy(false);
    }
  }

  async function handleConfirmDelete() {
    setIsBusy(true);
    try {
      await onDelete(workspace.id);
    } finally {
      setIsBusy(false);
      setConfirmDelete(false);
    }
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-zinc-200/90 bg-white transition-colors hover:border-zinc-300">
      <Link
        href={`/workspace/${workspace.id}`}
        className="relative flex h-36 flex-col justify-between border-b border-zinc-100 bg-zinc-50/70 p-3.5 transition-colors group-hover:bg-zinc-50"
        style={{
          backgroundImage:
            "radial-gradient(circle, rgba(161, 161, 170, 0.28) 1px, transparent 1px)",
          backgroundSize: "16px 16px",
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${
              isCreator
                ? "bg-white text-zinc-700 ring-1 ring-zinc-200/80"
                : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
            }`}
          >
            {isCreator ? "Milik saya" : "Bersama"}
          </span>

          <span className="text-[11px] tabular-nums text-zinc-500">
            {formatRelativeTime(workspace.updatedAt)}
          </span>
        </div>

        {/* Minimal spatial preview accent */}
        <div className="flex items-center gap-3 text-[11px] tabular-nums text-zinc-500">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3 w-3 text-zinc-400" />
            {workspace.memberCount}
          </span>
          <span className="inline-flex items-center gap-1">
            <CheckSquare className="h-3 w-3 text-zinc-400" />
            {workspace.taskCardCount} tugas
          </span>
          <span className="inline-flex items-center gap-1">
            <FileText className="h-3 w-3 text-zinc-400" />
            {workspace.documentCount} file
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between gap-3.5 p-4">
        <div className="min-w-0">
          {isRenaming ? (
            <form
              onSubmit={handleRenameSubmit}
              className="flex items-center gap-1.5"
            >
              <input
                type="text"
                autoFocus
                maxLength={100}
                value={draftTitle}
                onChange={(event) => setDraftTitle(event.target.value)}
                disabled={isBusy}
                className="h-8 min-w-0 flex-1 rounded-lg border border-indigo-600 bg-white px-2.5 text-sm font-medium text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
              />
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={isBusy}
                title="Simpan nama"
                className="h-8 w-8 p-0"
              >
                <Check className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={isBusy}
                onClick={() => {
                  setIsRenaming(false);
                  setDraftTitle(workspace.title);
                }}
                title="Batal"
                className="h-8 w-8 p-0"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </form>
          ) : (
            <Link
              href={`/workspace/${workspace.id}`}
              className="block truncate text-[15px] font-semibold text-zinc-900 transition-colors hover:text-indigo-600"
            >
              {workspace.title}
            </Link>
          )}
          <p className="mt-0.5 truncate text-xs text-zinc-500">
            Dibuat oleh {workspace.ownerName}
          </p>
        </div>

        {confirmDelete ? (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50/80 px-3 py-2 text-xs">
            <span className="font-medium text-red-700">Hapus kanvas ini?</span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="danger"
                size="sm"
                disabled={isBusy}
                onClick={handleConfirmDelete}
                className="h-7 px-2.5"
              >
                {isBusy ? "..." : "Hapus"}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={isBusy}
                onClick={() => setConfirmDelete(false)}
                className="h-7 px-2.5"
              >
                Batal
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 border-t border-zinc-100 pt-3">
            <ShareLinkButton shareToken={workspace.shareToken} compact />

            <div className="flex items-center gap-1">
              {isCreator && (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setDraftTitle(workspace.title);
                      setIsRenaming(true);
                    }}
                    title="Ubah nama kanvas"
                    aria-label="Ubah nama kanvas"
                    className="h-8 w-8 p-0 text-zinc-500 hover:text-zinc-900"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmDelete(true)}
                    title="Hapus kanvas"
                    aria-label="Hapus kanvas"
                    className="h-8 w-8 p-0 text-zinc-500 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </>
              )}
              <Link
                href={`/workspace/${workspace.id}`}
                className="inline-flex h-8 items-center rounded-lg bg-zinc-900 px-3 text-xs font-medium text-white transition-colors hover:bg-zinc-800"
              >
                Buka
              </Link>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
