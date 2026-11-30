"use client";

import {
  AlignJustify,
  Check,
  Copy,
  Download,
  FileText,
  Grid3x3,
  HelpCircle,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Printer,
  Scan,
  Square,
  X,
} from "lucide-react";
import {
  CANVAS_BG_META,
  MAX_ZOOM,
  MIN_ZOOM,
  type CanvasBgPattern,
} from "../canvas.constants";

const KEYBOARD_SHORTCUTS: ReadonlyArray<readonly [string, string]> = [
  ["Select / Blok", "V"],
  ["Geser Kanvas", "H / Space"],
  ["Coret / Stabilo", "P / M"],
  ["Panah / Hapus", "C / E"],
  ["Teks / Sticky", "T / S"],
  ["Pilih Semua", "Ctrl + A"],
  ["Salin / Tempel", "Ctrl + C / V"],
  ["Duplikat", "Ctrl + D"],
  ["Geser Presisi", "↑ ↓ ← →"],
  ["Hapus Terpilih", "Del"],
  ["Undo / Redo", "Ctrl + Z / Shift+Z"],
  ["Zoom Kanvas", "Ctrl + Scroll / Cubit"],
  ["Fit / Reset Zoom", "F / Ctrl + 0"],
];

interface CanvasZoomControlsProps {
  zoom: number;
  bgPattern: CanvasBgPattern;
  hasContent: boolean;
  isFullscreen: boolean;
  isExportMenuOpen: boolean;
  isShortcutsOpen: boolean;
  markdownCopied: boolean;
  onZoomStep: (direction: 1 | -1) => void;
  onResetZoom100: () => void;
  onCycleBgPattern: () => void;
  onToggleExportMenu: () => void;
  onCloseExportMenu: () => void;
  onExportPng: () => void;
  onExportPdfPrint: () => void;
  onExportMarkdown: () => void;
  onCopyMarkdown: () => void;
  onFitToContent: () => void;
  onToggleFullscreen: () => void;
  onToggleShortcuts: () => void;
  onCloseShortcuts: () => void;
}

export function CanvasZoomControls({
  zoom,
  bgPattern,
  hasContent,
  isFullscreen,
  isExportMenuOpen,
  isShortcutsOpen,
  markdownCopied,
  onZoomStep,
  onResetZoom100,
  onCycleBgPattern,
  onToggleExportMenu,
  onCloseExportMenu,
  onExportPng,
  onExportPdfPrint,
  onExportMarkdown,
  onCopyMarkdown,
  onFitToContent,
  onToggleFullscreen,
  onToggleShortcuts,
  onCloseShortcuts,
}: CanvasZoomControlsProps) {
  return (
    <>
      <div
        onPointerDown={(event) => event.stopPropagation()}
        className="absolute top-3 right-3 z-20 flex items-center gap-0.5 rounded-xl border border-zinc-200 bg-white/95 p-1 shadow-xs backdrop-blur-xs sm:top-auto sm:right-4 sm:bottom-4"
      >
        <button
          type="button"
          disabled={zoom <= MIN_ZOOM + 0.001}
          onClick={() => onZoomStep(-1)}
          title="Perkecil (Ctrl+-)"
          aria-label="Perkecil zoom"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-zinc-600"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onResetZoom100}
          title="Reset zoom ke 100% (Ctrl+0)"
          className="h-8 min-w-[44px] cursor-pointer rounded-lg px-1.5 text-xs font-medium tabular-nums text-zinc-700 transition-colors hover:bg-zinc-100 sm:min-w-[52px] sm:px-2"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          type="button"
          disabled={zoom >= MAX_ZOOM - 0.001}
          onClick={() => onZoomStep(1)}
          title="Perbesar (Ctrl++)"
          aria-label="Perbesar zoom"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-zinc-600"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <div className="mx-0.5 h-4 w-px bg-zinc-200" aria-hidden="true" />
        <button
          type="button"
          onClick={onCycleBgPattern}
          title={`Latar: ${CANVAS_BG_META[bgPattern].label} · Klik untuk ganti ke ${CANVAS_BG_META[bgPattern].nextLabel}`}
          aria-label={`Ganti latar kanvas (aktif: ${CANVAS_BG_META[bgPattern].label})`}
          className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-colors ${
            bgPattern === "ruled"
              ? "bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
              : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          }`}
        >
          {bgPattern === "grid" ? (
            <Grid3x3 className="h-3.5 w-3.5" />
          ) : bgPattern === "ruled" ? (
            <AlignJustify className="h-3.5 w-3.5" />
          ) : (
            <Square className="h-3.5 w-3.5" />
          )}
        </button>
        <button
          type="button"
          disabled={!hasContent}
          onClick={onToggleExportMenu}
          title="Ekspor kanvas (PNG, PDF, Markdown)"
          aria-label="Ekspor kanvas"
          aria-expanded={isExportMenuOpen}
          className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
            isExportMenuOpen
              ? "bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
              : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          }`}
        >
          <Download className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onFitToContent}
          title="Sesuaikan seluruh isi kanvas (F)"
          aria-label="Sesuaikan isi kanvas"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
        >
          <Scan className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleFullscreen}
          title={isFullscreen ? "Keluar layar penuh (Esc)" : "Mode layar penuh"}
          aria-label={isFullscreen ? "Keluar layar penuh" : "Mode layar penuh"}
          aria-pressed={isFullscreen}
          className={`hidden h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-colors sm:flex ${
            isFullscreen
              ? "bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
              : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          }`}
        >
          {isFullscreen ? (
            <Minimize2 className="h-3.5 w-3.5" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" />
          )}
        </button>
        <button
          type="button"
          onClick={onToggleShortcuts}
          title="Pintasan keyboard (?)"
          aria-label="Pintasan keyboard"
          aria-expanded={isShortcutsOpen}
          className={`hidden h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-colors sm:flex ${
            isShortcutsOpen
              ? "bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
              : "text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          }`}
        >
          <HelpCircle className="h-3.5 w-3.5" />
        </button>
      </div>

      {isExportMenuOpen && (
        <div
          onPointerDown={(event) => event.stopPropagation()}
          className="animate-modal-in absolute top-14 right-3 z-30 w-64 rounded-xl border border-zinc-200 bg-white/95 p-2 text-xs shadow-md backdrop-blur-xs sm:top-auto sm:right-4 sm:bottom-16"
        >
          <div className="mb-1.5 flex items-center justify-between px-2 pt-1">
            <span className="font-semibold text-zinc-900">
              Ekspor Ruang Kerja
            </span>
            <button
              type="button"
              onClick={onCloseExportMenu}
              aria-label="Tutup menu ekspor"
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={onExportPng}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
            >
              <ImageIcon className="h-4 w-4 shrink-0 text-indigo-600" />
              <div className="min-w-0">
                <p className="font-medium text-zinc-900">Gambar Kanvas (PNG)</p>
                <p className="text-[11px] text-zinc-500">
                  Resolusi 2x HD untuk PPT &amp; laporan
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={onExportPdfPrint}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
            >
              <Printer className="h-4 w-4 shrink-0 text-indigo-600" />
              <div className="min-w-0">
                <p className="font-medium text-zinc-900">Cetak / Simpan PDF</p>
                <p className="text-[11px] text-zinc-500">
                  Visual kanvas + daftar tugas &amp; catatan
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={onExportMarkdown}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
            >
              <FileText className="h-4 w-4 shrink-0 text-indigo-600" />
              <div className="min-w-0">
                <p className="font-medium text-zinc-900">
                  Ringkasan Markdown (.md)
                </p>
                <p className="text-[11px] text-zinc-500">
                  Checklist tugas &amp; catatan untuk Notion/Docs
                </p>
              </div>
            </button>
            <div className="my-1 border-t border-zinc-100" />
            <button
              type="button"
              onClick={onCopyMarkdown}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
            >
              {markdownCopied ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
              )}
              <span className="font-medium">
                {markdownCopied
                  ? "Markdown tersalin ke clipboard"
                  : "Salin sebagai Markdown"}
              </span>
            </button>
          </div>
        </div>
      )}

      {isShortcutsOpen && (
        <div
          onPointerDown={(event) => event.stopPropagation()}
          className="animate-modal-in absolute top-14 right-3 z-30 w-64 rounded-xl border border-zinc-200 bg-white/95 p-3.5 text-xs shadow-md backdrop-blur-xs sm:top-auto sm:right-4 sm:bottom-16"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="font-semibold text-zinc-900">
              Pintasan Keyboard
            </span>
            <button
              type="button"
              onClick={onCloseShortcuts}
              aria-label="Tutup pintasan"
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <dl className="space-y-1.5 text-zinc-600">
            {KEYBOARD_SHORTCUTS.map(([label, keys]) => (
              <div
                key={label}
                className="flex items-center justify-between gap-2"
              >
                <span>{label}</span>
                <kbd className="rounded border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-700">
                  {keys}
                </kbd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </>
  );
}
