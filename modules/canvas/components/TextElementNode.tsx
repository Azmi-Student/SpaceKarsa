"use client";

import { GripVertical, Trash2 } from "lucide-react";
import { useRef, type FocusEvent, type PointerEvent } from "react";
import { INK_COLORS, TEXT_SIZES } from "../canvas.constants";
import type { CanvasElementItem, TextPayload } from "../canvas.schema";

interface TextElementNodeProps {
  element: CanvasElementItem;
  payload: TextPayload;
  isSelected: boolean;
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
  isInteractive,
  isEraser,
  autoFocus = false,
  onSelect,
  onStartDrag,
  onChangePayload,
  onDelete,
}: TextElementNodeProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const lineCount = Math.max(1, payload.content.split("\n").length);

  function handleTextareaBlur(event: FocusEvent<HTMLTextAreaElement>) {
    const nextFocused = event.relatedTarget as Node | null;
    if (nextFocused && containerRef.current?.contains(nextFocused)) {
      return;
    }
    if (payload.content.trim().length === 0) {
      onDelete();
    }
  }

  return (
    <div
      ref={containerRef}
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
      }}
      className={`group absolute top-0 left-0 flex items-start gap-1 rounded-lg border px-2 py-1.5 transition-colors ${
        isSelected
          ? "border-indigo-500 bg-white/90 shadow-2xs"
          : "border-transparent hover:border-zinc-300/80"
      } ${isEraser ? "cursor-pointer hover:bg-red-50/60" : ""}`}
    >
      {/* Floating Format Bar when selected */}
      {isSelected && isInteractive && (
        <div
          onPointerDown={(event) => event.stopPropagation()}
          className="absolute -top-10 left-0 flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2 py-1 shadow-sm"
        >
          {INK_COLORS.map((color) => (
            <button
              key={color.id}
              type="button"
              onClick={() => onChangePayload({ ...payload, color: color.hex })}
              title={color.label}
              aria-label={`Ubah warna teks ke ${color.label}`}
              className={`h-4 w-4 cursor-pointer rounded-full ${
                payload.color === color.hex
                  ? "ring-2 ring-indigo-600 ring-offset-1"
                  : ""
              }`}
              style={{ backgroundColor: color.hex }}
            />
          ))}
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
            title="Hapus teks"
            aria-label="Hapus teks"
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
        aria-label="Geser teks"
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

      <textarea
        value={payload.content}
        autoFocus={autoFocus}
        readOnly={!isInteractive || isEraser}
        rows={lineCount}
        placeholder="Ketik teks..."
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
        className={`min-w-[160px] resize-none bg-transparent font-medium outline-none placeholder:text-zinc-400 ${
          !isInteractive || isEraser ? "pointer-events-none select-none" : ""
        }`}
      />
    </div>
  );
}
