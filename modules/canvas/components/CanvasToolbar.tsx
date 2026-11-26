"use client";

import {
  Eraser,
  Hand,
  Highlighter,
  MousePointer2,
  MoveUpRight,
  PenTool,
  Redo2,
  StickyNote,
  Type,
  Undo2,
  Upload,
  Wand2,
} from "lucide-react";
import {
  HIGHLIGHTER_COLORS,
  INK_COLORS,
  STICKY_STYLE_MAP,
  STROKE_WIDTHS,
  TEXT_SIZES,
  type CanvasTool,
} from "../canvas.constants";
import { STICKY_COLORS, type StickyColor } from "../canvas.schema";

interface CanvasToolbarProps {
  activeTool: CanvasTool;
  onSelectTool: (tool: CanvasTool) => void;
  inkColor: string;
  onChangeInkColor: (color: string) => void;
  highlighterColor: string;
  onChangeHighlighterColor: (color: string) => void;
  strokeWidth: number;
  onChangeStrokeWidth: (width: number) => void;
  stickyColor: StickyColor;
  onChangeStickyColor: (color: StickyColor) => void;
  textSize: number;
  onChangeTextSize: (size: number) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onUploadClick: () => void;
  onKarsaAiClick: () => void;
}

const PRIMARY_TOOLS: Array<{
  id: CanvasTool;
  label: string;
  shortcut: string;
  icon: typeof MousePointer2;
}> = [
  { id: "select", label: "Pilih & Blok Objek", shortcut: "V", icon: MousePointer2 },
  { id: "pan", label: "Geser Kanvas", shortcut: "H", icon: Hand },
  { id: "draw", label: "Coret Bebas", shortcut: "P", icon: PenTool },
  { id: "highlighter", label: "Stabilo", shortcut: "M", icon: Highlighter },
  { id: "connector", label: "Panah Penghubung", shortcut: "C", icon: MoveUpRight },
  { id: "eraser", label: "Hapus Coretan / Objek", shortcut: "E", icon: Eraser },
  { id: "text", label: "Tambah Teks", shortcut: "T", icon: Type },
  { id: "sticky", label: "Tambah Sticky Note", shortcut: "S", icon: StickyNote },
];

export function CanvasToolbar({
  activeTool,
  onSelectTool,
  inkColor,
  onChangeInkColor,
  highlighterColor,
  onChangeHighlighterColor,
  strokeWidth,
  onChangeStrokeWidth,
  stickyColor,
  onChangeStickyColor,
  textSize,
  onChangeTextSize,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onUploadClick,
  onKarsaAiClick,
}: CanvasToolbarProps) {
  const showOptionsBar =
    activeTool === "draw" ||
    activeTool === "highlighter" ||
    activeTool === "connector" ||
    activeTool === "text" ||
    activeTool === "sticky";

  return (
    <>
      {/* Main Responsive Floating Toolbar: bottom on mobile, left-aligned on tablet/desktop */}
      <aside
        aria-label="Alat kanvas"
        onPointerDown={(event) => event.stopPropagation()}
        className="fixed bottom-4 left-1/2 z-20 flex max-w-[calc(100vw-24px)] -translate-x-1/2 flex-row items-center gap-1 overflow-x-auto rounded-xl border border-zinc-200 bg-white/95 p-1.5 shadow-sm backdrop-blur-xs sm:absolute sm:top-1/2 sm:bottom-auto sm:left-4 sm:max-w-none sm:translate-x-0 sm:-translate-y-1/2 sm:flex-col sm:overflow-visible"
      >
        {PRIMARY_TOOLS.map((tool) => {
          const Icon = tool.icon;
          const isActive = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onSelectTool(tool.id)}
              title={`${tool.label} (${tool.shortcut})`}
              aria-label={tool.label}
              aria-pressed={isActive}
              className={`flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600/30 ${
                isActive
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
              }`}
            >
              <Icon className="h-4 w-4" />
            </button>
          );
        })}

        <div
          className="mx-0.5 h-6 w-px shrink-0 bg-zinc-200 sm:mx-0 sm:my-0.5 sm:h-px sm:w-6"
          aria-hidden="true"
        />

        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-35"
        >
          <Undo2 className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Shift+Z)"
          aria-label="Redo"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-35"
        >
          <Redo2 className="h-4 w-4" />
        </button>

        <div
          className="mx-0.5 h-6 w-px shrink-0 bg-zinc-200 sm:mx-0 sm:my-0.5 sm:h-px sm:w-6"
          aria-hidden="true"
        />

        <button
          type="button"
          onClick={onUploadClick}
          title="Unggah PDF / dokumen (atau seret file ke kanvas)"
          aria-label="Unggah dokumen"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600/30"
        >
          <Upload className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onKarsaAiClick}
          title="Karsa AI — Buat Actionable Task Card"
          aria-label="Buka Karsa AI"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-indigo-600 transition-colors hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600/30"
        >
          <Wand2 className="h-4 w-4" />
        </button>
      </aside>

      {/* Contextual Style Options Pill */}
      {showOptionsBar && (
        <div
          aria-label="Pengaturan alat aktif"
          onPointerDown={(event) => event.stopPropagation()}
          className="fixed bottom-[72px] left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-zinc-200 bg-white/95 px-3 py-1.5 shadow-sm backdrop-blur-xs sm:absolute sm:top-4 sm:bottom-auto sm:left-1/2"
        >
          {activeTool === "draw" && (
            <>
              <div className="flex items-center gap-1.5">
                {INK_COLORS.map((color) => (
                  <button
                    key={color.id}
                    type="button"
                    onClick={() => onChangeInkColor(color.hex)}
                    title={color.label}
                    aria-label={`Warna tinta ${color.label}`}
                    className={`h-5 w-5 cursor-pointer rounded-full transition-transform ${
                      inkColor === color.hex
                        ? "scale-110 ring-2 ring-indigo-600 ring-offset-2"
                        : "hover:scale-105"
                    }`}
                    style={{ backgroundColor: color.hex }}
                  />
                ))}
              </div>
              <div className="h-4 w-px bg-zinc-200" aria-hidden="true" />
              <div className="flex items-center gap-1">
                {STROKE_WIDTHS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => onChangeStrokeWidth(option.value)}
                    title={`Ketebalan ${option.label}`}
                    aria-label={`Ketebalan ${option.label}`}
                    className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-md transition-colors ${
                      strokeWidth === option.value
                        ? "bg-zinc-900 text-white"
                        : "text-zinc-600 hover:bg-zinc-100"
                    }`}
                  >
                    <span
                      className="rounded-full bg-current"
                      style={{
                        width: Math.min(option.value + 3, 12),
                        height: Math.min(option.value + 3, 12),
                      }}
                    />
                  </button>
                ))}
              </div>
            </>
          )}

          {activeTool === "highlighter" && (
            <div className="flex items-center gap-1.5">
              <span className="pr-1 text-xs text-zinc-500">Stabilo</span>
              {HIGHLIGHTER_COLORS.map((color) => (
                <button
                  key={color.id}
                  type="button"
                  onClick={() => onChangeHighlighterColor(color.hex)}
                  title={color.label}
                  aria-label={`Warna stabilo ${color.label}`}
                  className={`h-5 w-5 cursor-pointer rounded-full border border-black/10 transition-transform ${
                    highlighterColor === color.hex
                      ? "scale-110 ring-2 ring-indigo-600 ring-offset-2"
                      : "hover:scale-105"
                  }`}
                  style={{ backgroundColor: color.hex }}
                />
              ))}
            </div>
          )}

          {activeTool === "connector" && (
            <div className="flex items-center gap-1.5">
              <span className="pr-1 text-xs text-zinc-500">Warna panah</span>
              {INK_COLORS.map((color) => (
                <button
                  key={color.id}
                  type="button"
                  onClick={() => onChangeInkColor(color.hex)}
                  title={color.label}
                  aria-label={`Warna panah ${color.label}`}
                  className={`h-5 w-5 cursor-pointer rounded-full transition-transform ${
                    inkColor === color.hex
                      ? "scale-110 ring-2 ring-indigo-600 ring-offset-2"
                      : "hover:scale-105"
                  }`}
                  style={{ backgroundColor: color.hex }}
                />
              ))}
            </div>
          )}

          {activeTool === "text" && (
            <>
              <div className="flex items-center gap-1.5">
                {INK_COLORS.map((color) => (
                  <button
                    key={color.id}
                    type="button"
                    onClick={() => onChangeInkColor(color.hex)}
                    title={color.label}
                    aria-label={`Warna teks ${color.label}`}
                    className={`h-5 w-5 cursor-pointer rounded-full transition-transform ${
                      inkColor === color.hex
                        ? "scale-110 ring-2 ring-indigo-600 ring-offset-2"
                        : "hover:scale-105"
                    }`}
                    style={{ backgroundColor: color.hex }}
                  />
                ))}
              </div>
              <div className="h-4 w-px bg-zinc-200" aria-hidden="true" />
              <div className="flex items-center gap-1">
                {TEXT_SIZES.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => onChangeTextSize(option.value)}
                    className={`h-7 cursor-pointer rounded-md px-2 text-xs font-medium transition-colors ${
                      textSize === option.value
                        ? "bg-zinc-900 text-white"
                        : "text-zinc-600 hover:bg-zinc-100"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </>
          )}

          {activeTool === "sticky" && (
            <div className="flex items-center gap-1.5">
              <span className="pr-1 text-xs text-zinc-500">Warna</span>
              {STICKY_COLORS.map((colorKey) => {
                const style = STICKY_STYLE_MAP[colorKey];
                return (
                  <button
                    key={colorKey}
                    type="button"
                    onClick={() => onChangeStickyColor(colorKey)}
                    title={style.label}
                    aria-label={`Warna sticky note ${style.label}`}
                    className={`h-5 w-5 cursor-pointer rounded-full border border-black/10 transition-transform ${style.swatch} ${
                      stickyColor === colorKey
                        ? "scale-110 ring-2 ring-indigo-600 ring-offset-2"
                        : "hover:scale-105"
                    }`}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}
    </>
  );
}
