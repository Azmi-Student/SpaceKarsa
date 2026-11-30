"use client";

import { GripHorizontal, Trash2 } from "lucide-react";
import { useRef, type PointerEvent } from "react";
import { useI18n } from "@/lib/i18n/context";
import {
  DEFAULT_STICKY_HEIGHT,
  isStickyPresetColor,
  resolveStickyAccentHex,
  resolveStickyVisualStyle,
  STICKY_STYLE_MAP,
  STICKY_VARIANT_OPTIONS,
} from "../canvas.constants";
import {
  STICKY_COLORS,
  type CanvasElementItem,
  type StickyPayload,
  type StickyPresetColor,
  type StickyVariant,
} from "../canvas.schema";
import { CustomColorSwatch } from "./CustomColorSwatch";

interface StickyNoteNodeProps {
  element: CanvasElementItem;
  payload: StickyPayload;
  zoom: number;
  isSelected: boolean;
  showActionBar?: boolean;
  isInteractive: boolean;
  isEraser: boolean;
  autoFocus?: boolean;
  onSelect: () => void;
  onStartDrag: (event: PointerEvent<HTMLElement>) => void;
  onChangePayload: (next: StickyPayload) => void;
  onDelete: () => void;
}

export function StickyNoteNode({
  element,
  payload,
  zoom,
  isSelected,
  showActionBar = true,
  isInteractive,
  isEraser,
  autoFocus = false,
  onSelect,
  onStartDrag,
  onChangePayload,
  onDelete,
}: StickyNoteNodeProps) {
  const { locale, t } = useI18n();
  const variant: StickyVariant = payload.variant ?? "classic";
  const visual = resolveStickyVisualStyle(payload.color);
  const accentHex = resolveStickyAccentHex(payload.color);
  const isCard = variant === "card";
  const isPill = variant === "pill";

  const resizeStateRef = useRef<{
    startClientX: number;
    startClientY: number;
    originWidth: number;
    originHeight: number;
  } | null>(null);

  function handleSelectVariant(nextVariant: StickyVariant) {
    if (nextVariant === variant) return;
    let nextHeight = payload.height;
    if (nextVariant === "pill" && payload.height >= 160) {
      nextHeight = 96;
    } else if (nextVariant !== "pill" && payload.height < 140) {
      nextHeight = DEFAULT_STICKY_HEIGHT;
    }
    onChangePayload({
      ...payload,
      variant: nextVariant,
      height: nextHeight,
    });
  }

  function handleResizePointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (!isInteractive || isEraser) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    resizeStateRef.current = {
      startClientX: event.clientX,
      startClientY: event.clientY,
      originWidth: payload.width,
      originHeight: payload.height,
    };
  }

  function handleResizePointerMove(event: PointerEvent<HTMLButtonElement>) {
    const state = resizeStateRef.current;
    if (!state) return;
    event.stopPropagation();
    const minHeight = isPill ? 68 : 130;
    const nextWidth = Math.round(
      Math.min(520, Math.max(160, state.originWidth + (event.clientX - state.startClientX) / zoom)),
    );
    const nextHeight = Math.round(
      Math.min(520, Math.max(minHeight, state.originHeight + (event.clientY - state.startClientY) / zoom)),
    );
    if (nextWidth !== payload.width || nextHeight !== payload.height) {
      onChangePayload({ ...payload, width: nextWidth, height: nextHeight });
    }
  }

  function handleResizePointerUp(event: PointerEvent<HTMLButtonElement>) {
    if (!resizeStateRef.current) return;
    event.stopPropagation();
    resizeStateRef.current = null;
  }

  const surfaceContainerStyle = isCard
    ? {
        borderLeftWidth: 4,
        borderLeftColor: accentHex,
      }
    : visual.containerStyle;

  const surfaceContainerClass = isCard
    ? "rounded-xl border-zinc-200 bg-white"
    : isPill
      ? `rounded-[32px] ${visual.containerClass}`
      : `rounded-xl ${visual.containerClass}`;

  const textStyleClass = isCard
    ? "text-zinc-800 placeholder:text-zinc-400"
    : `${visual.textClass} ${visual.placeholderClass}`;

  const chromeStyleClass = isCard ? "text-zinc-400" : visual.chromeClass;

  return (
    <div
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
        width: payload.width,
        minHeight: payload.height,
        ...surfaceContainerStyle,
      }}
      className={`absolute top-0 left-0 flex flex-col border shadow-xs transition-shadow ${surfaceContainerClass} ${
        isSelected ? "ring-2 ring-indigo-600 ring-offset-2" : ""
      } ${isEraser ? "cursor-pointer hover:opacity-65" : ""}`}
    >
      {/* Floating Action Bar when single-selected */}
      {isSelected && showActionBar && isInteractive && (
        <div
          onPointerDown={(event) => event.stopPropagation()}
          className="absolute -top-11 left-0 flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2 py-1 whitespace-nowrap shadow-sm"
        >
          {STICKY_COLORS.map((colorKey: StickyPresetColor) => (
            <button
              key={colorKey}
              type="button"
              onClick={() =>
                onChangePayload({ ...payload, color: colorKey })
              }
              title={STICKY_STYLE_MAP[colorKey].label}
              aria-label={t(
                `Change color to ${STICKY_STYLE_MAP[colorKey].label}`,
                `Ubah warna ke ${STICKY_STYLE_MAP[colorKey].label}`,
              )}
              className={`h-4 w-4 cursor-pointer rounded-full border border-black/10 ${STICKY_STYLE_MAP[colorKey].swatch} ${
                payload.color === colorKey ? "ring-2 ring-indigo-600 ring-offset-1" : ""
              }`}
            />
          ))}
          <CustomColorSwatch
            size="sm"
            value={visual.pickerHex}
            isActive={!isStickyPresetColor(payload.color)}
            label={t("Pick custom sticky color", "Pilih warna sticky bebas")}
            onChange={(hex) => onChangePayload({ ...payload, color: hex })}
          />
          <div className="mx-0.5 h-3.5 w-px bg-zinc-200" aria-hidden="true" />
          <div
            role="group"
            aria-label={t("Sticky note style", "Model sticky note")}
            className="flex items-center rounded-md bg-zinc-100 p-0.5"
          >
            {STICKY_VARIANT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectVariant(opt.id)}
                className={`cursor-pointer rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                  variant === opt.id
                    ? "bg-white text-zinc-900 shadow-2xs"
                    : "text-zinc-500 hover:text-zinc-800"
                }`}
              >
                {locale === "id" ? opt.labelId : opt.label}
              </button>
            ))}
          </div>
          <div className="mx-0.5 h-3.5 w-px bg-zinc-200" aria-hidden="true" />
          <button
            type="button"
            onClick={onDelete}
            title={t("Delete sticky note", "Hapus sticky note")}
            aria-label={t("Delete sticky note", "Hapus sticky note")}
            className="flex h-6 w-6 cursor-pointer items-center justify-center rounded text-zinc-500 transition-colors hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Drag Handle Header */}
      <div
        onPointerDown={(event) => {
          if (isEraser || !isInteractive) return;
          event.stopPropagation();
          onSelect();
          onStartDrag(event);
        }}
        className={`flex touch-none items-center justify-center ${
          isPill ? "h-5 rounded-t-[32px]" : "h-7 rounded-t-xl"
        } ${isInteractive && !isEraser ? "cursor-grab active:cursor-grabbing" : ""}`}
      >
        <GripHorizontal className={`h-3.5 w-3.5 ${chromeStyleClass}`} />
      </div>

      {/* Inline Editable Textarea */}
      <textarea
        value={payload.content}
        autoFocus={autoFocus}
        spellCheck={false}
        readOnly={!isInteractive || isEraser}
        placeholder={t("Write a note...", "Tulis catatan...")}
        onChange={(event) =>
          onChangePayload({ ...payload, content: event.target.value })
        }
        onFocus={onSelect}
        className={`flex-1 resize-none bg-transparent text-sm leading-relaxed outline-none ${textStyleClass} ${
          isPill ? "px-5 pb-3 text-center font-medium" : "px-3.5 pb-3.5"
        } ${!isInteractive || isEraser ? "pointer-events-none select-none" : ""}`}
      />

      {/* Bottom-Right Resize Handle */}
      {isSelected && isInteractive && !isEraser && (
        <button
          type="button"
          tabIndex={-1}
          aria-label={t("Resize sticky note", "Ubah ukuran sticky note")}
          title="Seret untuk ubah ukuran"
          onPointerDown={handleResizePointerDown}
          onPointerMove={handleResizePointerMove}
          onPointerUp={handleResizePointerUp}
          onPointerCancel={handleResizePointerUp}
          className={`absolute right-1.5 bottom-1.5 flex h-4 w-4 cursor-nwse-resize touch-none items-end justify-end rounded-br-lg p-0.5 hover:text-indigo-600 ${chromeStyleClass}`}
        >
          <span className="block h-2 w-2 border-r-2 border-b-2 border-current" />
        </button>
      )}
    </div>
  );
}
