"use client";

import {
  ExternalLink,
  FileText,
  GripHorizontal,
  Loader2,
  Trash2,
  Wand2,
} from "lucide-react";
import { useState, type PointerEvent } from "react";
import { useI18n } from "@/lib/i18n/context";
import { getDocumentTypeLabel } from "@/modules/documents/documents.constants";
import type { CanvasElementItem, DocumentPayload } from "../canvas.schema";

interface DocumentNodeProps {
  element: CanvasElementItem;
  payload: DocumentPayload;
  workspaceId: string;
  isSelected: boolean;
  isInteractive: boolean;
  isGeneratingTask: boolean;
  onSelect: () => void;
  onStartDrag: (event: PointerEvent<HTMLElement>) => void;
  onGenerateTask: () => void;
  onDelete: () => void;
}

export function DocumentNode({
  element,
  payload,
  workspaceId,
  isSelected,
  isInteractive,
  isGeneratingTask,
  onSelect,
  onStartDrag,
  onGenerateTask,
  onDelete,
}: DocumentNodeProps) {
  const { locale, t } = useI18n();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const fileUrl = `/api/workspaces/${workspaceId}/documents/${payload.documentId}/file`;
  const typeLabel = getDocumentTypeLabel(payload.docType, locale).label;
  const hasText = payload.chunkCount > 0;

  return (
    <div
      data-canvas-node="true"
      data-canvas-node-id={element.id}
      onPointerDown={(event) => {
        if (!isInteractive) return;
        event.stopPropagation();
        onSelect();
      }}
      style={{
        transform: `translate3d(${element.posX}px, ${element.posY}px, 0)`,
        width: 272,
      }}
      className={`absolute top-0 left-0 rounded-xl border border-zinc-200 bg-white shadow-xs ${
        isSelected ? "ring-2 ring-indigo-600 ring-offset-2" : ""
      }`}
    >
      <div
        onPointerDown={(event) => {
          if (!isInteractive) return;
          event.stopPropagation();
          onSelect();
          onStartDrag(event);
        }}
        className={`flex h-6 touch-none items-center justify-center rounded-t-xl border-b border-zinc-100 ${
          isInteractive ? "cursor-grab active:cursor-grabbing" : ""
        }`}
      >
        <GripHorizontal className="h-3.5 w-3.5 text-zinc-300" />
      </div>

      <div className="p-3.5">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-600">
            <FileText className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p
              title={payload.fileName}
              className="truncate text-sm font-semibold text-zinc-900"
            >
              {payload.fileName}
            </p>
            <p className="mt-0.5 text-xs tabular-nums text-zinc-500">
              {payload.fileKind === "pdf"
                ? t(`${payload.pageCount} pages`, `${payload.pageCount} halaman`)
                : t("Text file", "File teks")}
              {hasText
                ? t(
                    ` · ${payload.chunkCount} chunks indexed`,
                    ` · ${payload.chunkCount} bagian terindeks`,
                  )
                : ""}
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <span
            className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
              payload.docType === "material"
                ? "bg-indigo-50 text-indigo-700"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            {typeLabel}
          </span>

          {hasText ? (
            <span className="text-[11px] text-emerald-700">
              {t("Text extracted", "Teks terbaca")}
            </span>
          ) : (
            <span
              title={t(
                "No readable text found. This file may be an image-only scan.",
                "Tidak ada teks yang bisa dibaca. Mungkin file ini berupa hasil scan gambar.",
              )}
              className="text-[11px] text-amber-700"
            >
              {t("No text found", "Tidak ada teks")}
            </span>
          )}
        </div>

        <div
          onPointerDown={(event) => event.stopPropagation()}
          className="mt-3 flex items-center justify-between gap-1 border-t border-zinc-100 pt-2.5"
        >
          <div className="flex items-center gap-1">
            <a
              href={fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>{t("Open", "Buka")}</span>
            </a>

            {hasText && isInteractive && (
              <button
                type="button"
                onClick={onGenerateTask}
                disabled={isGeneratingTask}
                title={t(
                  "Extract this document into an Actionable Task Card with Karsa AI",
                  "Ekstrak isi dokumen menjadi Actionable Task Card via Karsa AI",
                )}
                className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                  payload.docType === "task"
                    ? "bg-indigo-600 text-white hover:bg-indigo-700"
                    : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                }`}
              >
                {isGeneratingTask ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Wand2 className="h-3.5 w-3.5" />
                )}
                <span>
                  {isGeneratingTask
                    ? t("Working...", "Proses...")
                    : t("Create Task", "Buat Task")}
                </span>
              </button>
            )}
          </div>

          {isInteractive &&
            (confirmingDelete ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onDelete}
                  className="h-8 cursor-pointer rounded-lg bg-red-600 px-2.5 text-xs font-medium text-white transition-colors hover:bg-red-700"
                >
                  {t("Delete", "Hapus")}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  className="h-8 cursor-pointer rounded-lg px-2.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100"
                >
                  {t("Cancel", "Batal")}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                title={t("Remove document from canvas", "Hapus dokumen dari kanvas")}
                aria-label={t("Remove document", "Hapus dokumen")}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}
