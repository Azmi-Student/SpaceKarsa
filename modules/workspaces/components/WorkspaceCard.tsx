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
import { useI18n } from "@/lib/i18n/context";
import { buildCanvasBackgroundStyle } from "@/modules/canvas/canvas.constants";
import type { WorkspaceSummary } from "../workspaces.schema";
import { ShareLinkButton } from "./ShareLinkButton";

interface WorkspaceCardProps {
  workspace: WorkspaceSummary;
  selectionMode?: boolean;
  isSelected?: boolean;
  onToggleSelect?: (id: string) => void;
  onRename: (id: string, title: string) => Promise<void>;
  onRequestDelete: (workspace: WorkspaceSummary) => void;
}

export function WorkspaceCard({
  workspace,
  selectionMode = false,
  isSelected = false,
  onToggleSelect,
  onRename,
  onRequestDelete,
}: WorkspaceCardProps) {
  const { locale, t } = useI18n();
  const [isRenaming, setIsRenaming] = useState(false);
  const [draftTitle, setDraftTitle] = useState(workspace.title);
  const [isBusy, setIsBusy] = useState(false);

  const isCreator = workspace.accessRole === "creator";
  const isSelectable = selectionMode && isCreator;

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

  return (
    <article
      onClick={
        isSelectable && onToggleSelect
          ? () => onToggleSelect(workspace.id)
          : undefined
      }
      className={`group flex flex-col overflow-hidden rounded-xl border bg-white transition-all duration-200 ${
        isSelected
          ? "border-indigo-600 ring-2 ring-indigo-600/20"
          : "border-zinc-200/90 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-sm"
      } ${isSelectable ? "cursor-pointer select-none" : ""}`}
    >
      <Link
        href={`/workspace/${workspace.id}`}
        onClick={(event) => {
          if (selectionMode) {
            event.preventDefault();
          }
        }}
        className="relative flex h-36 flex-col justify-between border-b border-zinc-100 p-3.5 transition-colors"
        style={buildCanvasBackgroundStyle("grid", { x: 0, y: 0, zoom: 1 }, 16)}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {isSelectable && (
              <span
                aria-hidden="true"
                className={`flex h-5 w-5 items-center justify-center rounded-md border transition-colors ${
                  isSelected
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : "border-zinc-300 bg-white"
                }`}
              >
                {isSelected && <Check className="h-3.5 w-3.5" />}
              </span>
            )}
            <span
              className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${
                isCreator
                  ? "bg-white text-zinc-700 ring-1 ring-zinc-200/80"
                  : workspace.accessRole === "viewer"
                    ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200/80"
                    : "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80"
              }`}
            >
              {isCreator
                ? t("Owner", "Milik saya")
                : workspace.accessRole === "viewer"
                  ? t("View only", "Hanya Lihat")
                  : t("Shared", "Bersama")}
            </span>
          </div>

          <span className="text-[11px] tabular-nums text-zinc-500">
            {formatRelativeTime(workspace.updatedAt, locale)}
          </span>
        </div>

        {workspace.previewItems.length > 0 && (
          <svg
            viewBox="0 0 240 82"
            aria-hidden="true"
            className="pointer-events-none my-auto h-[74px] w-full overflow-visible"
          >
            {workspace.previewItems.map((item, idx) =>
              item.kind === "line" ? (
                <line
                  key={`l-${idx}`}
                  x1={item.x1}
                  y1={item.y1}
                  x2={item.x2}
                  y2={item.y2}
                  stroke={item.stroke}
                  strokeWidth={1.3}
                  strokeOpacity={0.7}
                  strokeLinecap="round"
                />
              ) : (
                <rect
                  key={`b-${idx}`}
                  x={item.x}
                  y={item.y}
                  width={item.w}
                  height={item.h}
                  rx={item.variant === "text" ? 1.5 : 3}
                  fill={item.fill}
                  stroke={item.stroke}
                  strokeWidth={item.variant === "text" ? 0 : 1}
                />
              ),
            )}
          </svg>
        )}

        <div className="flex items-center gap-3 text-[11px] tabular-nums text-zinc-500">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3 w-3 text-zinc-400" />
            {workspace.memberCount}
          </span>
          <span className="inline-flex items-center gap-1">
            <CheckSquare className="h-3 w-3 text-zinc-400" />
            {workspace.taskCardCount} {t("tasks", "tugas")}
          </span>
          <span className="inline-flex items-center gap-1">
            <FileText className="h-3 w-3 text-zinc-400" />
            {workspace.documentCount} {t("files", "file")}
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
                size="icon"
                disabled={isBusy}
                title={t("Save name", "Simpan nama")}
                aria-label={t("Save name", "Simpan nama")}
              >
                <Check className="h-4 w-4" />
              </Button>
              <Button
                variant="secondary"
                size="icon"
                disabled={isBusy}
                onClick={() => {
                  setIsRenaming(false);
                  setDraftTitle(workspace.title);
                }}
                title={t("Cancel", "Batal")}
                aria-label={t("Cancel rename", "Batal ubah nama")}
              >
                <X className="h-4 w-4" />
              </Button>
            </form>
          ) : (
            <Link
              href={`/workspace/${workspace.id}`}
              onClick={(event) => {
                if (selectionMode) {
                  event.preventDefault();
                }
              }}
              className="block truncate text-[15px] font-semibold text-zinc-900 transition-colors hover:text-indigo-600"
            >
              {workspace.title}
            </Link>
          )}
          <p className="mt-0.5 truncate text-xs text-zinc-500">
            {t("Created by", "Dibuat oleh")} {workspace.ownerName}
          </p>
        </div>

        {selectionMode ? (
          <div className="flex items-center justify-between border-t border-zinc-100 pt-3 text-xs">
            <span
              className={
                isCreator
                  ? isSelected
                    ? "font-medium text-indigo-600"
                    : "text-zinc-500"
                  : "text-zinc-400"
              }
            >
              {!isCreator
                ? t("Only owner can delete", "Hanya pembuat yang dapat menghapus")
                : isSelected
                  ? t("Selected for deletion", "Terpilih untuk dihapus")
                  : t("Click card to select", "Klik kartu untuk memilih")}
            </span>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 border-t border-zinc-100 pt-3">
            <ShareLinkButton
              shareToken={workspace.shareToken}
              disabled={!workspace.linkShareEnabled}
              compact
            />

            <div className="flex items-center gap-1">
              {isCreator && (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setDraftTitle(workspace.title);
                      setIsRenaming(true);
                    }}
                    title={t("Rename canvas", "Ubah nama kanvas")}
                    aria-label={t("Rename canvas", "Ubah nama kanvas")}
                    className="text-zinc-500 hover:text-zinc-900"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onRequestDelete(workspace)}
                    title={t("Delete canvas", "Hapus kanvas")}
                    aria-label={t("Delete canvas", "Hapus kanvas")}
                    className="text-zinc-500 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
