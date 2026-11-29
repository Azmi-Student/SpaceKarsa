"use client";

import type { ViewportState } from "@/modules/canvas/canvas.geometry";
import type { RemoteCursor } from "../realtime.schema";

interface LiveCursorsOverlayProps {
  cursors: RemoteCursor[];
  viewport: ViewportState;
}

export function LiveCursorsOverlay({
  cursors,
  viewport,
}: LiveCursorsOverlayProps) {
  if (cursors.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-15 overflow-hidden"
    >
      {cursors.map((cursor) => {
        const screenX = viewport.x + cursor.x * viewport.zoom;
        const screenY = viewport.y + cursor.y * viewport.zoom;

        return (
          <div
            key={cursor.socketId}
            style={{
              transform: `translate3d(${screenX}px, ${screenY}px, 0)`,
              transition: "transform 75ms linear",
            }}
            className="absolute top-0 left-0 will-change-transform"
          >
            {/* Crisp FigJam-style Pointer Arrow */}
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              className="drop-shadow-xs"
            >
              <path
                d="M4.5 3.5L19.5 11.2L12.6 13.1L9.8 19.8L4.5 3.5Z"
                fill={cursor.color}
                stroke="#ffffff"
                strokeWidth="1.75"
                strokeLinejoin="round"
              />
            </svg>
            {/* Teammate Name Pill */}
            <span
              style={{ backgroundColor: cursor.color }}
              className="ml-3 -mt-1 inline-block max-w-[140px] truncate rounded-full px-2 py-0.5 text-[10px] font-semibold text-white shadow-xs ring-1 ring-white/80"
            >
              {cursor.name}
            </span>
          </div>
        );
      })}
    </div>
  );
}
