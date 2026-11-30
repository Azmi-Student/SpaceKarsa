"use client";

import {
  BringToFront,
  CheckSquare,
  ClipboardPaste,
  Copy,
  Download,
  Files,
  Highlighter,
  ListChecks,
  Maximize,
  MessageSquareText,
  Scan,
  StickyNote,
  Trash2,
  Type,
  Wand2,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/context";

interface CanvasContextMenuProps {
  x: number;
  y: number;
  selectedCount: number;
  selectedText?: string;
  hasSelectedNotes: boolean;
  hasClipboard: boolean;
  isTaskGenerating: boolean;
  hasAnyItems: boolean;
  onCopySelectedText: () => void;
  onAskAiAboutText: () => void;
  onActivateHighlighter: () => void;
  onAddStickyHere: () => void;
  onAddTextHere: () => void;
  onOpenManualTask: () => void;
  onOpenKarsaAi: () => void;
  onCopySelected: () => void;
  onPasteHere: () => void;
  onDuplicateSelected: () => void;
  onBringToFront: () => void;
  onGenerateTaskFromSelection: () => void;
  onDeleteSelected: () => void;
  onSelectAll: () => void;
  onFitToContent: () => void;
  onResetZoom: () => void;
  onExportPng: () => void;
}

export function CanvasContextMenu({
  x,
  y,
  selectedCount,
  selectedText,
  hasSelectedNotes,
  hasClipboard,
  isTaskGenerating,
  hasAnyItems,
  onCopySelectedText,
  onAskAiAboutText,
  onActivateHighlighter,
  onAddStickyHere,
  onAddTextHere,
  onOpenManualTask,
  onOpenKarsaAi,
  onCopySelected,
  onPasteHere,
  onDuplicateSelected,
  onBringToFront,
  onGenerateTaskFromSelection,
  onDeleteSelected,
  onSelectAll,
  onFitToContent,
  onResetZoom,
  onExportPng,
}: CanvasContextMenuProps) {
  const { t } = useI18n();
  const trimmedText = selectedText?.trim() ?? "";
  const previewSnippet =
    trimmedText.length > 18 ? `${trimmedText.slice(0, 18)}…` : trimmedText;

  return (
    <div
      role="menu"
      aria-label={t("Canvas context menu", "Menu konteks kanvas")}
      onPointerDown={(event) => event.stopPropagation()}
      onContextMenu={(event) => event.preventDefault()}
      style={{ left: x, top: y }}
      className="animate-modal-in absolute z-40 w-60 rounded-xl border border-zinc-200 bg-white/97 p-1.5 text-xs shadow-lg backdrop-blur-xs"
    >
      {trimmedText && (
        <>
          <button
            type="button"
            role="menuitem"
            onClick={onAskAiAboutText}
            className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-indigo-700 transition-colors hover:bg-indigo-50"
          >
            <span className="flex min-w-0 items-center gap-2">
              <MessageSquareText className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {t("Ask AI", "Tanya AI")}: &ldquo;{previewSnippet}&rdquo;
              </span>
            </span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={onCopySelectedText}
            className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          >
            <span className="flex items-center gap-2">
              <Copy className="h-3.5 w-3.5 text-zinc-500" />
              <span>{t("Copy Selected Text", "Salin Teks Terpilih")}</span>
            </span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={onActivateHighlighter}
            className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-amber-700 transition-colors hover:bg-amber-50"
          >
            <span className="flex items-center gap-2">
              <Highlighter className="h-3.5 w-3.5" />
              <span>{t("Highlight with Marker", "Sorot pakai Stabilo")}</span>
            </span>
            <kbd className="font-mono text-[10px] text-amber-500">M</kbd>
          </button>
          <div className="my-1 h-px bg-zinc-100" role="separator" />
        </>
      )}
      {(selectedCount > 0 || hasClipboard) && (
        <>
          {selectedCount > 0 && hasSelectedNotes && (
            <button
              type="button"
              role="menuitem"
              disabled={isTaskGenerating}
              onClick={onGenerateTaskFromSelection}
              className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-indigo-700 transition-colors hover:bg-indigo-50 disabled:opacity-50"
            >
              <span className="flex items-center gap-2">
                <Wand2 className="h-3.5 w-3.5" />
                <span>
                  {isTaskGenerating
                    ? t("Processing...", "Memproses...")
                    : t("Turn into AI Task", "Jadikan Task AI")}
                </span>
              </span>
            </button>
          )}
          {selectedCount > 0 && (
            <button
              type="button"
              role="menuitem"
              onClick={onCopySelected}
              className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
            >
              <span className="flex items-center gap-2">
                <Copy className="h-3.5 w-3.5 text-zinc-500" />
                <span>
                  {t("Copy", "Salin")} ({selectedCount})
                </span>
              </span>
              <kbd className="font-mono text-[10px] text-zinc-400">Ctrl+C</kbd>
            </button>
          )}
          {hasClipboard && (
            <button
              type="button"
              role="menuitem"
              onClick={onPasteHere}
              className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
            >
              <span className="flex items-center gap-2">
                <ClipboardPaste className="h-3.5 w-3.5 text-zinc-500" />
                <span>{t("Paste here", "Tempel di sini")}</span>
              </span>
              <kbd className="font-mono text-[10px] text-zinc-400">Ctrl+V</kbd>
            </button>
          )}
          {selectedCount > 0 && (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={onDuplicateSelected}
                className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
              >
                <span className="flex items-center gap-2">
                  <Files className="h-3.5 w-3.5 text-zinc-500" />
                  <span>
                    {t("Duplicate", "Duplikat")} ({selectedCount})
                  </span>
                </span>
                <kbd className="font-mono text-[10px] text-zinc-400">
                  Ctrl+D
                </kbd>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={onBringToFront}
                className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
              >
                <span className="flex items-center gap-2">
                  <BringToFront className="h-3.5 w-3.5 text-zinc-500" />
                  <span>{t("Bring to Front", "Bawa ke Depan")}</span>
                </span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={onDeleteSelected}
                className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-red-600 transition-colors hover:bg-red-50"
              >
                <span className="flex items-center gap-2">
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>
                    {t("Delete", "Hapus")} ({selectedCount})
                  </span>
                </span>
                <kbd className="font-mono text-[10px] text-red-400">Del</kbd>
              </button>
            </>
          )}
          <div className="my-1 h-px bg-zinc-100" role="separator" />
        </>
      )}

      <button
        type="button"
        role="menuitem"
        onClick={onAddStickyHere}
        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
      >
        <span className="flex items-center gap-2">
          <StickyNote className="h-3.5 w-3.5 text-zinc-500" />
          <span>{t("Add Sticky Note here", "Tambah Sticky di sini")}</span>
        </span>
        <kbd className="font-mono text-[10px] text-zinc-400">S</kbd>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={onAddTextHere}
        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
      >
        <span className="flex items-center gap-2">
          <Type className="h-3.5 w-3.5 text-zinc-500" />
          <span>{t("Add Text here", "Tambah Teks di sini")}</span>
        </span>
        <kbd className="font-mono text-[10px] text-zinc-400">T</kbd>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={onOpenManualTask}
        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
      >
        <span className="flex items-center gap-2">
          <ListChecks className="h-3.5 w-3.5 text-zinc-500" />
          <span>{t("Add Manual Task", "Tambah Task Manual")}</span>
        </span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={onOpenKarsaAi}
        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-indigo-700 transition-colors hover:bg-indigo-50"
      >
        <span className="flex items-center gap-2">
          <Wand2 className="h-3.5 w-3.5" />
          <span>{t("Open Karsa AI", "Buka Karsa AI")}</span>
        </span>
      </button>

      <div className="my-1 h-px bg-zinc-100" role="separator" />

      {hasAnyItems && (
        <button
          type="button"
          role="menuitem"
          onClick={onSelectAll}
          className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
        >
          <span className="flex items-center gap-2">
            <CheckSquare className="h-3.5 w-3.5 text-zinc-500" />
            <span>{t("Select All", "Pilih Semua")}</span>
          </span>
          <kbd className="font-mono text-[10px] text-zinc-400">Ctrl+A</kbd>
        </button>
      )}

      <button
        type="button"
        role="menuitem"
        onClick={onFitToContent}
        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
      >
        <span className="flex items-center gap-2">
          <Scan className="h-3.5 w-3.5 text-zinc-500" />
          <span>{t("Fit to Content", "Sesuaikan Isi Kanvas")}</span>
        </span>
        <kbd className="font-mono text-[10px] text-zinc-400">F</kbd>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={onResetZoom}
        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
      >
        <span className="flex items-center gap-2">
          <Maximize className="h-3.5 w-3.5 text-zinc-500" />
          <span>{t("Reset Zoom 100%", "Reset Zoom 100%")}</span>
        </span>
        <kbd className="font-mono text-[10px] text-zinc-400">Ctrl+0</kbd>
      </button>

      {hasAnyItems && (
        <button
          type="button"
          role="menuitem"
          onClick={onExportPng}
          className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
        >
          <span className="flex items-center gap-2">
            <Download className="h-3.5 w-3.5 text-zinc-500" />
            <span>{t("Export Canvas (PNG)", "Ekspor Kanvas (PNG)")}</span>
          </span>
        </button>
      )}
    </div>
  );
}
