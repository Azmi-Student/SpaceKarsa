"use client";

import { GripHorizontal, Trash2 } from "lucide-react";
import { useRef, type PointerEvent } from "react";
import {
  isStickyPresetColor,
  resolveStickyVisualStyle,
  STICKY_STYLE_MAP,
} from "../canvas.constants";
import {
  STICKY_COLORS,
  type CanvasElementItem,
  type StickyPayload,
  type StickyPresetColor,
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
  const visual = resolveStickyVisualStyle(payload.color);
  const resizeStateRef = useRef<{
    startClientX: number;
    startClientY: number;
    originWidth: number;
    originHeight: number;
  } | null>(null);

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
    const nextWidth = Math.round(
      Math.min(520, Math.max(160, state.originWidth + (event.clientX - state.startClientX) / zoom)),
    );
    const nextHeight = Math.round(
      Math.min(520, Math.max(130, state.originHeight + (event.clientY - state.startClientY) / zoom)),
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
        ...visual.containerStyle,
      }}
      className={`absolute top-0 left-0 flex flex-col rounded-xl border shadow-xs transition-shadow ${visual.containerClass} ${
        isSelected ? "ring-2 ring-indigo-600 ring-offset-2" : ""
      } ${isEraser ? "cursor-pointer hover:opacity-65" : ""}`}
    >
      {/* Floating Action Bar when single-selected */}
      {isSelected && showActionBar && isInteractive && (
        <div
          onPointerDown={(event) => event.stopPropagation()}
          className="absolute -top-10 left-0 flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2 py-1 shadow-sm"
        >
          {STICKY_COLORS.map((colorKey: StickyPresetColor) => (
            <button
              key={colorKey}
              type="button"
              onClick={() =>
                onChangePayload({ ...payload, color: colorKey })
              }
              title={STICKY_STYLE_MAP[colorKey].label}
              aria-label={`Ubah warna ke ${STICKY_STYLE_MAP[colorKey].label}`}
              className={`h-4 w-4 cursor-pointer rounded-full border border-black/10 ${STICKY_STYLE_MAP[colorKey].swatch} ${
                payload.color === colorKey ? "ring-2 ring-indigo-600 ring-offset-1" : ""
              }`}
            />
          ))}
          <CustomColorSwatch
            size="sm"
            value={visual.pickerHex}
            isActive={!isStickyPresetColor(payload.color)}
            label="Pilih warna sticky bebas"
            onChange={(hex) => onChangePayload({ ...payload, color: hex })}
          />
          <div className="mx-0.5 h-3.5 w-px bg-zinc-200" aria-hidden="true" />
          <button
            type="button"
            onClick={onDelete}
            title="Hapus sticky note"
            aria-label="Hapus sticky note"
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
        className={`flex h-7 touch-none items-center justify-center rounded-t-xl ${
          isInteractive && !isEraser ? "cursor-grab active:cursor-grabbing" : ""
        }`}
      >
        <GripHorizontal className={`h-3.5 w-3.5 ${visual.chromeClass}`} />
      </div>

      {/* Inline Editable Textarea */}
      <textarea
        value={payload.content}
        autoFocus={autoFocus}
        spellCheck={false}
        readOnly={!isInteractive || isEraser}
        placeholder="Tulis catatan..."
        onChange={(event) =>
          onChangePayload({ ...payload, content: event.target.value })
        }
        onFocus={onSelect}
        className={`flex-1 resize-none bg-transparent px-3.5 pb-3.5 text-sm leading-relaxed outline-none ${visual.placeholderClass} ${visual.textClass} ${
          !isInteractive || isEraser ? "pointer-events-none select-none" : ""
        }`}
      />

      {/* Bottom-Right Resize Handle */}
      {isSelected && isInteractive && !isEraser && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Ubah ukuran sticky note"
          title="Seret untuk ubah ukuran"
          onPointerDown={handleResizePointerDown}
          onPointerMove={handleResizePointerMove}
          onPointerUp={handleResizePointerUp}
          onPointerCancel={handleResizePointerUp}
          className={`absolute right-1 bottom-1 flex h-4 w-4 cursor-nwse-resize touch-none items-end justify-end rounded-br-lg p-0.5 hover:text-indigo-600 ${visual.chromeClass}`}
        >
          <span className="block h-2 w-2 border-r-2 border-b-2 border-current" />
        </button>
      )}
    </div>
  );
}
