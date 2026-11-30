"use client";

import {
  Eraser,
  Hand,
  Highlighter,
  LayoutTemplate,
  ListChecks,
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
import { useState, type FocusEvent, type MouseEvent } from "react";
import {
  ERASER_MODE_OPTIONS,
  HIGHLIGHTER_COLORS,
  HIGHLIGHTER_WIDTHS,
  INK_COLORS,
  isStickyPresetColor,
  resolveStickyVisualStyle,
  STICKY_STYLE_MAP,
  STICKY_VARIANT_OPTIONS,
  STROKE_WIDTHS,
  TEXT_SIZES,
  type CanvasTool,
  type EraserMode,
} from "../canvas.constants";
import {
  STICKY_COLORS,
  type ConnectorArrowHeads,
  type ConnectorCurve,
  type ConnectorLineStyle,
  type StickyColor,
  type StickyVariant,
} from "../canvas.schema";
import { ConnectorStyleControls } from "./ConnectorStyleControls";
import { CustomColorSwatch } from "./CustomColorSwatch";

interface CanvasToolbarProps {
  activeTool: CanvasTool;
  onSelectTool: (tool: CanvasTool) => void;
  inkColor: string;
  onChangeInkColor: (color: string) => void;
  highlighterColor: string;
  onChangeHighlighterColor: (color: string) => void;
  highlighterWidth: number;
  onChangeHighlighterWidth: (width: number) => void;
  strokeWidth: number;
  onChangeStrokeWidth: (width: number) => void;
  stickyColor: StickyColor;
  onChangeStickyColor: (color: StickyColor) => void;
  stickyVariant: StickyVariant;
  onChangeStickyVariant: (variant: StickyVariant) => void;
  textSize: number;
  onChangeTextSize: (size: number) => void;
  connectorCurve: ConnectorCurve;
  onChangeConnectorCurve: (curve: ConnectorCurve) => void;
  connectorLineStyle: ConnectorLineStyle;
  onChangeConnectorLineStyle: (style: ConnectorLineStyle) => void;
  connectorArrowHeads: ConnectorArrowHeads;
  onChangeConnectorArrowHeads: (heads: ConnectorArrowHeads) => void;
  eraserMode: EraserMode;
  onChangeEraserMode: (mode: EraserMode) => void;
  strokeCount: number;
  totalItemCount: number;
  onClearAllStrokes: () => void;
  onClearEntireCanvas: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  isTemplatesOpen: boolean;
  onToggleTemplates: () => void;
  onCreateTaskClick: () => void;
  onUploadClick: () => void;
  isKarsaAiOpen: boolean;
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

interface EraserOptionsControlsProps {
  eraserMode: EraserMode;
  onChangeEraserMode: (mode: EraserMode) => void;
  strokeCount: number;
  totalItemCount: number;
  onClearAllStrokes: () => void;
  onClearEntireCanvas: () => void;
}

function EraserOptionsControls({
  eraserMode,
  onChangeEraserMode,
  strokeCount,
  totalItemCount,
  onClearAllStrokes,
  onClearEntireCanvas,
}: EraserOptionsControlsProps) {
  const [confirmTarget, setConfirmTarget] = useState<"strokes" | "all" | null>(
    null,
  );

  return (
    <>
      <div
        role="group"
        aria-label="Mode penghapus"
        className="flex items-center rounded-md bg-zinc-100 p-0.5"
      >
        {ERASER_MODE_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => {
              setConfirmTarget(null);
              onChangeEraserMode(opt.id);
            }}
            className={`cursor-pointer rounded px-2 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
              eraserMode === opt.id
                ? "bg-white text-zinc-900 shadow-2xs"
                : "text-zinc-500 hover:text-zinc-800"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="h-4 w-px bg-zinc-200" aria-hidden="true" />

      {confirmTarget === "strokes" ? (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setConfirmTarget(null);
              onClearAllStrokes();
            }}
            className="h-7 cursor-pointer rounded-md bg-red-600 px-2 text-[11px] font-medium whitespace-nowrap text-white hover:bg-red-700"
          >
            Yakin hapus ({strokeCount})?
          </button>
          <button
            type="button"
            onClick={() => setConfirmTarget(null)}
            className="h-7 cursor-pointer rounded-md px-1.5 text-[11px] font-medium text-zinc-500 hover:bg-zinc-100"
          >
            Batal
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={strokeCount === 0}
          onClick={() => setConfirmTarget("strokes")}
          className="h-7 cursor-pointer rounded-md px-2 text-[11px] font-medium whitespace-nowrap text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Hapus Coretan{strokeCount > 0 ? ` (${strokeCount})` : ""}
        </button>
      )}

      {confirmTarget === "all" ? (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setConfirmTarget(null);
              onClearEntireCanvas();
            }}
            className="h-7 cursor-pointer rounded-md bg-red-600 px-2 text-[11px] font-medium whitespace-nowrap text-white hover:bg-red-700"
          >
            Kosongkan semua?
          </button>
          <button
            type="button"
            onClick={() => setConfirmTarget(null)}
            className="h-7 cursor-pointer rounded-md px-1.5 text-[11px] font-medium text-zinc-500 hover:bg-zinc-100"
          >
            Batal
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={totalItemCount === 0}
          onClick={() => setConfirmTarget("all")}
          className="h-7 cursor-pointer rounded-md px-2 text-[11px] font-medium whitespace-nowrap text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Bersihkan Kanvas
        </button>
      )}
    </>
  );
}

export function CanvasToolbar({
  activeTool,
  onSelectTool,
  inkColor,
  onChangeInkColor,
  highlighterColor,
  onChangeHighlighterColor,
  highlighterWidth,
  onChangeHighlighterWidth,
  strokeWidth,
  onChangeStrokeWidth,
  stickyColor,
  onChangeStickyColor,
  stickyVariant,
  onChangeStickyVariant,
  textSize,
  onChangeTextSize,
  connectorCurve,
  onChangeConnectorCurve,
  connectorLineStyle,
  onChangeConnectorLineStyle,
  connectorArrowHeads,
  onChangeConnectorArrowHeads,
  eraserMode,
  onChangeEraserMode,
  strokeCount,
  totalItemCount,
  onClearAllStrokes,
  onClearEntireCanvas,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  isTemplatesOpen,
  onToggleTemplates,
  onCreateTaskClick,
  onUploadClick,
  isKarsaAiOpen,
  onKarsaAiClick,
}: CanvasToolbarProps) {
  const [tooltip, setTooltip] = useState<{
    label: string;
    shortcut?: string;
    top: number;
    left: number;
  } | null>(null);

  const showTooltip = (
    event: MouseEvent<HTMLButtonElement> | FocusEvent<HTMLButtonElement>,
    label: string,
    shortcut?: string,
  ) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setTooltip({
      label,
      shortcut,
      top: rect.top + rect.height / 2,
      left: rect.right + 10,
    });
  };

  const hideTooltip = () => setTooltip(null);

  const showOptionsBar =
    activeTool === "draw" ||
    activeTool === "highlighter" ||
    activeTool === "connector" ||
    activeTool === "eraser" ||
    activeTool === "text" ||
    activeTool === "sticky";

  return (
    <>
      {/* Main Responsive Floating Toolbar: bottom on mobile, left-aligned on tablet/desktop */}
      <aside
        aria-label="Alat kanvas"
        onPointerDown={(event) => event.stopPropagation()}
        onScroll={hideTooltip}
        className="fixed bottom-4 left-1/2 z-20 flex max-w-[calc(100vw-24px)] -translate-x-1/2 flex-row items-center gap-1 overflow-x-auto rounded-xl border border-zinc-200 bg-white/95 p-1.5 shadow-sm backdrop-blur-xs sm:absolute sm:top-1/2 sm:bottom-auto sm:left-4 sm:max-h-[calc(100%-24px)] sm:max-w-none sm:translate-x-0 sm:-translate-y-1/2 sm:flex-col sm:gap-0.5 sm:overflow-y-auto sm:p-1"
      >
        {PRIMARY_TOOLS.map((tool) => {
          const Icon = tool.icon;
          const isActive = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => {
                hideTooltip();
                onSelectTool(tool.id);
              }}
              onMouseEnter={(e) => showTooltip(e, tool.label, tool.shortcut)}
              onMouseLeave={hideTooltip}
              onFocus={(e) => showTooltip(e, tool.label, tool.shortcut)}
              onBlur={hideTooltip}
              aria-label={tool.label}
              aria-pressed={isActive}
              className={`flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600/30 sm:h-9 sm:w-9 ${
                isActive
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
              }`}
            >
              <Icon className="h-4 w-4" />
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => {
            hideTooltip();
            onCreateTaskClick();
          }}
          onMouseEnter={(e) => showTooltip(e, "Task Card Manual")}
          onMouseLeave={hideTooltip}
          onFocus={(e) => showTooltip(e, "Task Card Manual")}
          onBlur={hideTooltip}
          aria-label="Tambah Task Card Manual"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600/30 sm:h-9 sm:w-9"
        >
          <ListChecks className="h-4 w-4" />
        </button>

        <div
          className="mx-0.5 h-6 w-px shrink-0 bg-zinc-200 sm:mx-0 sm:my-1 sm:h-px sm:w-5"
          aria-hidden="true"
        />

        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          onMouseEnter={(e) => showTooltip(e, "Undo", "Ctrl+Z")}
          onMouseLeave={hideTooltip}
          onFocus={(e) => showTooltip(e, "Undo", "Ctrl+Z")}
          onBlur={hideTooltip}
          aria-label="Undo"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-35 sm:h-9 sm:w-9"
        >
          <Undo2 className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          onMouseEnter={(e) => showTooltip(e, "Redo", "Ctrl+Shift+Z")}
          onMouseLeave={hideTooltip}
          onFocus={(e) => showTooltip(e, "Redo", "Ctrl+Shift+Z")}
          onBlur={hideTooltip}
          aria-label="Redo"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-35 sm:h-9 sm:w-9"
        >
          <Redo2 className="h-4 w-4" />
        </button>

        <div
          className="mx-0.5 h-6 w-px shrink-0 bg-zinc-200 sm:mx-0 sm:my-1 sm:h-px sm:w-5"
          aria-hidden="true"
        />

        <button
          type="button"
          onClick={() => {
            hideTooltip();
            onToggleTemplates();
          }}
          onMouseEnter={(e) => showTooltip(e, "Sisipkan Template")}
          onMouseLeave={hideTooltip}
          onFocus={(e) => showTooltip(e, "Sisipkan Template")}
          onBlur={hideTooltip}
          aria-label="Sisipkan template"
          aria-expanded={isTemplatesOpen}
          className={`flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600/30 sm:h-9 sm:w-9 ${
            isTemplatesOpen
              ? "bg-indigo-50 text-indigo-600"
              : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
          }`}
        >
          <LayoutTemplate className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => {
            hideTooltip();
            onUploadClick();
          }}
          onMouseEnter={(e) => showTooltip(e, "Unggah PDF / Dokumen")}
          onMouseLeave={hideTooltip}
          onFocus={(e) => showTooltip(e, "Unggah PDF / Dokumen")}
          onBlur={hideTooltip}
          aria-label="Unggah dokumen"
          className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600/30 sm:h-9 sm:w-9"
        >
          <Upload className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => {
            hideTooltip();
            onKarsaAiClick();
          }}
          onMouseEnter={(e) => showTooltip(e, "Karsa AI")}
          onMouseLeave={hideTooltip}
          onFocus={(e) => showTooltip(e, "Karsa AI")}
          onBlur={hideTooltip}
          aria-label="Buka Karsa AI"
          aria-expanded={isKarsaAiOpen}
          className={`flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600/30 sm:h-9 sm:w-9 ${
            isKarsaAiOpen
              ? "bg-indigo-600 text-white"
              : "text-indigo-600 hover:bg-indigo-50"
          }`}
        >
          <Wand2 className="h-4 w-4" />
        </button>
      </aside>

      {/* Instant Desktop Hover Tooltip (fixed outside overflow-y-auto aside so never clipped) */}
      {tooltip && (
        <div
          role="tooltip"
          style={{ top: tooltip.top, left: tooltip.left }}
          className="pointer-events-none fixed z-50 hidden -translate-y-1/2 items-center gap-1.5 rounded-lg bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap text-white shadow-md sm:flex"
        >
          <span>{tooltip.label}</span>
          {tooltip.shortcut && (
            <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-200">
              {tooltip.shortcut}
            </kbd>
          )}
        </div>
      )}

      {/* Contextual Style Options Pill */}
      {showOptionsBar && (
        <div
          aria-label="Pengaturan alat aktif"
          onPointerDown={(event) => event.stopPropagation()}
          className="animate-modal-in fixed bottom-[72px] left-1/2 z-20 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-2 overflow-x-auto rounded-xl border border-zinc-200 bg-white/95 px-3 py-1.5 shadow-sm backdrop-blur-xs sm:absolute sm:top-4 sm:bottom-auto sm:left-1/2 sm:max-w-none sm:overflow-visible"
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
                      inkColor.toLowerCase() === color.hex
                        ? "scale-110 ring-2 ring-indigo-600 ring-offset-2"
                        : "hover:scale-105"
                    }`}
                    style={{ backgroundColor: color.hex }}
                  />
                ))}
                <CustomColorSwatch
                  value={inkColor}
                  isActive={
                    !INK_COLORS.some(
                      (c) => c.hex === inkColor.toLowerCase(),
                    )
                  }
                  label="Warna tinta bebas"
                  onChange={onChangeInkColor}
                />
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
            <>
              <div className="flex items-center gap-1.5">
                {HIGHLIGHTER_COLORS.map((color) => (
                  <button
                    key={color.id}
                    type="button"
                    onClick={() => onChangeHighlighterColor(color.hex)}
                    title={color.label}
                    aria-label={`Warna stabilo ${color.label}`}
                    className={`h-5 w-5 cursor-pointer rounded-full border border-black/10 transition-transform ${
                      highlighterColor.toLowerCase() === color.hex
                        ? "scale-110 ring-2 ring-indigo-600 ring-offset-2"
                        : "hover:scale-105"
                    }`}
                    style={{ backgroundColor: color.hex }}
                  />
                ))}
                <CustomColorSwatch
                  value={highlighterColor}
                  isActive={
                    !HIGHLIGHTER_COLORS.some(
                      (c) => c.hex === highlighterColor.toLowerCase(),
                    )
                  }
                  label="Warna stabilo bebas"
                  onChange={onChangeHighlighterColor}
                />
              </div>
              <div className="h-4 w-px bg-zinc-200" aria-hidden="true" />
              <div className="flex items-center gap-1">
                {HIGHLIGHTER_WIDTHS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => onChangeHighlighterWidth(option.value)}
                    title={`Ketebalan stabilo ${option.label}`}
                    className={`cursor-pointer rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                      highlighterWidth === option.value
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

          {activeTool === "connector" && (
            <>
              <div className="flex items-center gap-1.5">
                {INK_COLORS.map((color) => (
                  <button
                    key={color.id}
                    type="button"
                    onClick={() => onChangeInkColor(color.hex)}
                    title={color.label}
                    aria-label={`Warna panah ${color.label}`}
                    className={`h-5 w-5 cursor-pointer rounded-full transition-transform ${
                      inkColor.toLowerCase() === color.hex
                        ? "scale-110 ring-2 ring-indigo-600 ring-offset-2"
                        : "hover:scale-105"
                    }`}
                    style={{ backgroundColor: color.hex }}
                  />
                ))}
                <CustomColorSwatch
                  value={inkColor}
                  isActive={
                    !INK_COLORS.some((c) => c.hex === inkColor.toLowerCase())
                  }
                  label="Warna panah bebas"
                  onChange={onChangeInkColor}
                />
              </div>

              <div className="h-4 w-px bg-zinc-200" aria-hidden="true" />

              <ConnectorStyleControls
                curve={connectorCurve}
                lineStyle={connectorLineStyle}
                arrowHeads={connectorArrowHeads}
                onChangeCurve={onChangeConnectorCurve}
                onChangeLineStyle={onChangeConnectorLineStyle}
                onChangeArrowHeads={onChangeConnectorArrowHeads}
              />
            </>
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
                      inkColor.toLowerCase() === color.hex
                        ? "scale-110 ring-2 ring-indigo-600 ring-offset-2"
                        : "hover:scale-105"
                    }`}
                    style={{ backgroundColor: color.hex }}
                  />
                ))}
                <CustomColorSwatch
                  value={inkColor}
                  isActive={
                    !INK_COLORS.some((c) => c.hex === inkColor.toLowerCase())
                  }
                  label="Warna teks bebas"
                  onChange={onChangeInkColor}
                />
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

          {activeTool === "eraser" && (
            <EraserOptionsControls
              eraserMode={eraserMode}
              onChangeEraserMode={onChangeEraserMode}
              strokeCount={strokeCount}
              totalItemCount={totalItemCount}
              onClearAllStrokes={onClearAllStrokes}
              onClearEntireCanvas={onClearEntireCanvas}
            />
          )}

          {activeTool === "sticky" && (
            <>
              <div className="flex items-center gap-1.5">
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
                <CustomColorSwatch
                  value={resolveStickyVisualStyle(stickyColor).pickerHex}
                  isActive={!isStickyPresetColor(stickyColor)}
                  label="Warna sticky note bebas"
                  onChange={onChangeStickyColor}
                />
              </div>
              <div className="h-4 w-px bg-zinc-200" aria-hidden="true" />
              <div
                role="group"
                aria-label="Model sticky note"
                className="flex items-center rounded-md bg-zinc-100 p-0.5"
              >
                {STICKY_VARIANT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeStickyVariant(opt.id)}
                    className={`cursor-pointer rounded px-2 py-0.5 text-[11px] font-medium transition-colors ${
                      stickyVariant === opt.id
                        ? "bg-white text-zinc-900 shadow-2xs"
                        : "text-zinc-500 hover:text-zinc-800"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
