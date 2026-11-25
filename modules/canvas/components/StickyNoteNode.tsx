"use client";

import { GripHorizontal, Trash2 } from "lucide-react";
import type { PointerEvent } from "react";
import { STICKY_STYLE_MAP } from "../canvas.constants";
import {
  STICKY_COLORS,
  type CanvasElementItem,
  type StickyColor,
  type StickyPayload,
} from "../canvas.schema";

interface StickyNoteNodeProps {
  element: CanvasElementItem;
  payload: StickyPayload;
  isSelected: boolean;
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
  isSelected,
  isInteractive,
  isEraser,
  autoFocus = false,
  onSelect,
  onStartDrag,
  onChangePayload,
  onDelete,
}: StickyNoteNodeProps) {
  const style = STICKY_STYLE_MAP[payload.color];

  return (
    <div
      data-canvas-node="true"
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
      }}
      className={`absolute top-0 left-0 flex flex-col rounded-xl border shadow-xs transition-shadow ${style.bg} ${style.border} ${
        isSelected ? "ring-2 ring-indigo-600 ring-offset-2" : ""
      } ${isEraser ? "cursor-pointer hover:opacity-65" : ""}`}
    >
      {/* Floating Action Bar when selected */}
      {isSelected && isInteractive && (
        <div
          onPointerDown={(event) => event.stopPropagation()}
          className="absolute -top-10 left-0 flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2 py-1 shadow-sm"
        >
          {STICKY_COLORS.map((colorKey: StickyColor) => (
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
        <GripHorizontal className="h-3.5 w-3.5 text-black/25" />
      </div>

      {/* Inline Editable Textarea */}
      <textarea
        value={payload.content}
        autoFocus={autoFocus}
        readOnly={!isInteractive || isEraser}
        placeholder="Tulis catatan..."
        onChange={(event) =>
          onChangePayload({ ...payload, content: event.target.value })
        }
        onFocus={onSelect}
        className={`flex-1 resize-none bg-transparent px-3.5 pb-3.5 text-sm leading-relaxed outline-none placeholder:text-black/35 ${style.text} ${
          !isInteractive || isEraser ? "pointer-events-none select-none" : ""
        }`}
      />
    </div>
  );
}
