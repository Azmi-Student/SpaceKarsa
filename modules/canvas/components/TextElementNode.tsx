"use client";

import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Ban,
  Bold,
  GripVertical,
  Italic,
  Trash2,
  Underline,
} from "lucide-react";
import { useRef, type FocusEvent, type PointerEvent } from "react";
import { useI18n } from "@/lib/i18n/context";
import { INK_COLORS, TEXT_SIZES } from "../canvas.constants";
import type { CanvasElementItem, TextPayload } from "../canvas.schema";
import { CustomColorSwatch } from "./CustomColorSwatch";

interface TextElementNodeProps {
  element: CanvasElementItem;
  payload: TextPayload;
  isSelected: boolean;
  showActionBar?: boolean;
  isInteractive: boolean;
  isEraser: boolean;
  autoFocus?: boolean;
  onSelect: () => void;
  onStartDrag: (event: PointerEvent<HTMLElement>) => void;
  onChangePayload: (next: TextPayload) => void;
  onDelete: () => void;
}

export function TextElementNode({
  element,
  payload,
  isSelected,
  showActionBar = true,
  isInteractive,
  isEraser,
  autoFocus = false,
  onSelect,
  onStartDrag,
  onChangePayload,
  onDelete,
}: TextElementNodeProps) {
  const { locale, t } = useI18n();
  const containerRef = useRef<HTMLDivElement | null>(null);

  function handleTextareaBlur(event: FocusEvent<HTMLTextAreaElement>) {
    const nextFocused = event.relatedTarget as Node | null;
    if (nextFocused && containerRef.current?.contains(nextFocused)) {
      return;
    }
    if (payload.content.trim().length === 0) {
      onDelete();
    }
  }

  const textAlign = payload.align ?? "left";
  const nextAlign =
    textAlign === "left"
      ? "center"
      : textAlign === "center"
        ? "right"
        : "left";
  const AlignIcon =
    textAlign === "center"
      ? AlignCenter
      : textAlign === "right"
        ? AlignRight
        : AlignLeft;
  const textStyleClasses = [
    payload.bold ? "font-bold" : "font-medium",
    payload.italic ? "italic" : "",
    payload.underline ? "underline underline-offset-2" : "",
    textAlign === "center"
      ? "text-center"
      : textAlign === "right"
        ? "text-right"
        : "text-left",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      ref={containerRef}
      data-canvas-node="true"
      data-canvas-node-id={element.id}
      onPointerDown={(event) => {
        if (isEraser) {
          event.stopPropagation();
          onDelete();
          return;
        }
        if (!isInteractive) return;
        event.stopPropagation();
        onSelect();
      }}
      style={{
        transform: `translate3d(${element.posX}px, ${element.posY}px, 0)`,
        ...(payload.backgroundColor
          ? { backgroundColor: payload.backgroundColor }
          : {}),
      }}
      className={`group absolute top-0 left-0 flex w-max max-w-[820px] items-start gap-1 rounded-lg border transition-colors ${
        payload.backgroundColor ? "px-3 py-2 shadow-2xs" : "px-2 py-1.5"
      } ${
        isSelected
          ? `border-indigo-500 ${payload.backgroundColor ? "" : "bg-white/90"} shadow-2xs`
          : payload.backgroundColor
            ? "border-black/10 hover:border-black/20"
            : "border-transparent hover:border-zinc-300/80"
      } ${isEraser ? "cursor-pointer hover:bg-red-50/60" : ""}`}
    >
      {/* Floating Format Bar when single-selected */}
      {isSelected && showActionBar && isInteractive && (
        <div
          onPointerDown={(event) => event.stopPropagation()}
          className="absolute -top-10 left-0 flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2 py-1 shadow-sm"
        >
          {INK_COLORS.map((color) => {
            const colorLabel = locale === "id" ? color.labelId : color.label;
            return (
              <button
                key={color.id}
                type="button"
                onClick={() => onChangePayload({ ...payload, color: color.hex })}
                title={colorLabel}
                aria-label={t(
                  `Change text color to ${colorLabel}`,
                  `Ubah warna teks ke ${colorLabel}`,
                )}
                className={`h-4 w-4 cursor-pointer rounded-full ${
                  payload.color.toLowerCase() === color.hex
                    ? "ring-2 ring-indigo-600 ring-offset-1"
                    : ""
                }`}
                style={{ backgroundColor: color.hex }}
              />
            );
          })}
          <CustomColorSwatch
            size="sm"
            value={payload.color}
            isActive={
              !INK_COLORS.some((c) => c.hex === payload.color.toLowerCase())
            }
            label={t("Pick custom text color", "Pilih warna teks bebas")}
            onChange={(hex) => onChangePayload({ ...payload, color: hex })}
          />
          <div className="mx-0.5 h-3.5 w-px bg-zinc-200" aria-hidden="true" />
          <span className="text-[10px] font-medium text-zinc-400">
            {t("Fill", "Latar")}
          </span>
          <button
            type="button"
            onClick={() =>
              onChangePayload({ ...payload, backgroundColor: null })
            }
            title={t("No fill (transparent)", "Tanpa latar (transparan)")}
            aria-label={t("No text background", "Tanpa latar teks")}
            className={`flex h-4 w-4 cursor-pointer items-center justify-center rounded-full border border-zinc-300 bg-white text-zinc-400 transition-colors hover:text-zinc-700 ${
              !payload.backgroundColor
                ? "ring-2 ring-indigo-600 ring-offset-1"
                : ""
            }`}
          >
            <Ban className="h-2.5 w-2.5" />
          </button>
          <CustomColorSwatch
            size="sm"
            value={payload.backgroundColor ?? "#fef3c7"}
            isActive={Boolean(payload.backgroundColor)}
            label={t("Pick text background color", "Pilih warna latar teks")}
            onChange={(hex) =>
              onChangePayload({ ...payload, backgroundColor: hex })
            }
          />
          <div className="mx-0.5 h-3.5 w-px bg-zinc-200" aria-hidden="true" />
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() =>
                onChangePayload({ ...payload, bold: !payload.bold })
              }
              title={t("Bold", "Tebal (Bold)")}
              aria-label={t("Bold", "Tebal")}
              aria-pressed={Boolean(payload.bold)}
              className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded transition-colors ${
                payload.bold
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-600 hover:bg-zinc-100"
              }`}
            >
              <Bold className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() =>
                onChangePayload({ ...payload, italic: !payload.italic })
              }
              title={t("Italic", "Miring (Italic)")}
              aria-label={t("Italic", "Miring")}
              aria-pressed={Boolean(payload.italic)}
              className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded transition-colors ${
                payload.italic
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-600 hover:bg-zinc-100"
              }`}
            >
              <Italic className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() =>
                onChangePayload({ ...payload, underline: !payload.underline })
              }
              title={t("Underline", "Garis bawah (Underline)")}
              aria-label={t("Underline", "Garis bawah")}
              aria-pressed={Boolean(payload.underline)}
              className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded transition-colors ${
                payload.underline
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-600 hover:bg-zinc-100"
              }`}
            >
              <Underline className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => onChangePayload({ ...payload, align: nextAlign })}
              title={t(
                "Cycle text alignment (Left / Center / Right)",
                "Ubah perataan teks (Kiri / Tengah / Kanan)",
              )}
              aria-label={t("Change text alignment", "Ubah perataan teks")}
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded text-zinc-600 transition-colors hover:bg-zinc-100"
            >
              <AlignIcon className="h-3 w-3" />
            </button>
          </div>
          <div className="mx-0.5 h-3.5 w-px bg-zinc-200" aria-hidden="true" />
          {TEXT_SIZES.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() =>
                onChangePayload({ ...payload, fontSize: option.value })
              }
              className={`h-6 cursor-pointer rounded px-1.5 text-[11px] font-medium ${
                payload.fontSize === option.value
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-600 hover:bg-zinc-100"
              }`}
            >
              {option.label}
            </button>
          ))}
          <div className="mx-0.5 h-3.5 w-px bg-zinc-200" aria-hidden="true" />
          <button
            type="button"
            onClick={onDelete}
            title={t("Delete text", "Hapus teks")}
            aria-label={t("Delete text", "Hapus teks")}
            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded text-zinc-500 transition-colors hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Drag Handle */}
      <button
        type="button"
        tabIndex={-1}
        aria-label={t("Drag text", "Geser teks")}
        onPointerDown={(event) => {
          if (isEraser || !isInteractive) return;
          event.stopPropagation();
          onSelect();
          onStartDrag(event);
        }}
        className={`mt-1 flex h-6 w-4 shrink-0 items-center justify-center rounded text-zinc-400 transition-opacity ${
          isSelected
            ? "opacity-100"
            : "opacity-0 group-hover:opacity-100"
        } ${isInteractive && !isEraser ? "cursor-grab active:cursor-grabbing" : "pointer-events-none"}`}
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>

      <div className="grid min-w-[140px] max-w-[780px]">
        <span
          aria-hidden="true"
          style={{
            fontSize: `${payload.fontSize}px`,
            lineHeight: 1.35,
          }}
          className={`invisible col-start-1 row-start-1 whitespace-pre-wrap break-words ${textStyleClasses}`}
        >
          {(payload.content || t("Type text...", "Ketik teks...")) + "\u00A0"}
        </span>
        <textarea
          value={payload.content}
          autoFocus={autoFocus}
          spellCheck={false}
          readOnly={!isInteractive || isEraser}
          rows={1}
          placeholder={t("Type text...", "Ketik teks...")}
          onChange={(event) =>
            onChangePayload({ ...payload, content: event.target.value })
          }
          onFocus={onSelect}
          onBlur={handleTextareaBlur}
          style={{
            fontSize: `${payload.fontSize}px`,
            color: payload.color,
            lineHeight: 1.35,
          }}
          className={`col-start-1 row-start-1 h-full w-full resize-none overflow-hidden bg-transparent outline-none placeholder:text-zinc-400 ${textStyleClasses} ${
            !isInteractive || isEraser ? "pointer-events-none select-none" : ""
          }`}
        />
      </div>
    </div>
  );
}
