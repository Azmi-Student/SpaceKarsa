"use client";

import {
  BookOpen,
  ClipboardCheck,
  FilePlus2,
  GitBranch,
  Grid2x2,
  Map as MapIcon,
  Plus,
  Presentation,
  Users,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import {
  buildCanvasBackgroundStyle,
  resolveStickyPreviewHex,
} from "../canvas.constants";
import {
  buildCanvasTemplateElements,
  type CanvasTemplateId,
} from "../canvas.templates";

export const TEMPLATE_ICON_MAP: Record<CanvasTemplateId, LucideIcon> = {
  blank: FilePlus2,
  group_task: Users,
  lecture_notes: BookOpen,
  mindmap: GitBranch,
  exam_prep: ClipboardCheck,
  flowchart: Workflow,
  project_roadmap: MapIcon,
  swot_matrix: Grid2x2,
  presentation_outline: Presentation,
};

interface ThumbBox {
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  stroke: string;
  isText: boolean;
}

interface ThumbLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  stroke: string;
}

interface TemplatePreviewGeometry {
  boxes: ThumbBox[];
  lines: ThumbLine[];
}

const VIEW_W = 240;
const VIEW_H = 112;
const previewCache = new Map<CanvasTemplateId, TemplatePreviewGeometry>();

function getTemplatePreviewGeometry(
  templateId: CanvasTemplateId,
): TemplatePreviewGeometry {
  const cached = previewCache.get(templateId);
  if (cached) return cached;

  const blueprints = buildCanvasTemplateElements(templateId, 0, 0);
  if (blueprints.length === 0) {
    const empty: TemplatePreviewGeometry = { boxes: [], lines: [] };
    previewCache.set(templateId, empty);
    return empty;
  }

  type RawBox = {
    id?: string;
    x: number;
    y: number;
    w: number;
    h: number;
    fill: string;
    stroke: string;
    isText: boolean;
  };
  type RawLine = {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    stroke: string;
  };

  const rawBoxes: RawBox[] = [];
  const boxById = new Map<string, RawBox>();

  for (const bp of blueprints) {
    if (bp.payload.kind === "sticky") {
      const palette = resolveStickyPreviewHex(bp.payload.color);
      const box: RawBox = {
        id: bp.id,
        x: bp.posX,
        y: bp.posY,
        w: bp.payload.width,
        h: bp.payload.height,
        fill: palette.fill,
        stroke: palette.stroke,
        isText: false,
      };
      rawBoxes.push(box);
      if (bp.id) boxById.set(bp.id, box);
    } else if (bp.payload.kind === "text") {
      // Skip small helper tip lines so thumbnails stay crisp and legible
      if (bp.payload.fontSize < 17) continue;
      const estW = Math.min(
        460,
        Math.max(150, bp.payload.content.length * bp.payload.fontSize * 0.45),
      );
      const estH = Math.max(22, bp.payload.fontSize * 1.1);
      const box: RawBox = {
        id: bp.id,
        x: bp.posX,
        y: bp.posY,
        w: estW,
        h: estH,
        fill: "#d4d4d8",
        stroke: "transparent",
        isText: true,
      };
      rawBoxes.push(box);
    }
  }

  const rawLines: RawLine[] = [];
  for (const bp of blueprints) {
    if (bp.payload.kind !== "connector") continue;
    const fromBox = bp.payload.fromElementId
      ? boxById.get(bp.payload.fromElementId)
      : undefined;
    const toBox = bp.payload.toElementId
      ? boxById.get(bp.payload.toElementId)
      : undefined;
    if (fromBox && toBox) {
      rawLines.push({
        x1: fromBox.x + fromBox.w / 2,
        y1: fromBox.y + fromBox.h / 2,
        x2: toBox.x + toBox.w / 2,
        y2: toBox.y + toBox.h / 2,
        stroke: bp.payload.color ?? "#6366f1",
      });
    }
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const b of rawBoxes) {
    if (b.x < minX) minX = b.x;
    if (b.y < minY) minY = b.y;
    if (b.x + b.w > maxX) maxX = b.x + b.w;
    if (b.y + b.h > maxY) maxY = b.y + b.h;
  }

  const pad = 12;
  const contentW = Math.max(160, maxX - minX);
  const contentH = Math.max(96, maxY - minY);
  const scale = Math.min(
    (VIEW_W - pad * 2) / contentW,
    (VIEW_H - pad * 2) / contentH,
  );
  const offsetX = (VIEW_W - contentW * scale) / 2 - minX * scale;
  const offsetY = (VIEW_H - contentH * scale) / 2 - minY * scale;

  const geometry: TemplatePreviewGeometry = {
    lines: rawLines.map((l) => ({
      x1: Math.round((l.x1 * scale + offsetX) * 10) / 10,
      y1: Math.round((l.y1 * scale + offsetY) * 10) / 10,
      x2: Math.round((l.x2 * scale + offsetX) * 10) / 10,
      y2: Math.round((l.y2 * scale + offsetY) * 10) / 10,
      stroke: l.stroke,
    })),
    boxes: rawBoxes.map((b) => ({
      x: Math.round((b.x * scale + offsetX) * 10) / 10,
      y: Math.round((b.y * scale + offsetY) * 10) / 10,
      w: Math.max(6, Math.round(b.w * scale * 10) / 10),
      h: Math.max(b.isText ? 3.5 : 8, Math.round(b.h * scale * 10) / 10),
      fill: b.fill,
      stroke: b.stroke,
      isText: b.isText,
    })),
  };

  previewCache.set(templateId, geometry);
  return geometry;
}

interface TemplateThumbnailProps {
  templateId: CanvasTemplateId;
  compact?: boolean;
}

export function TemplateThumbnail({
  templateId,
  compact = false,
}: TemplateThumbnailProps) {
  const geometry = getTemplatePreviewGeometry(templateId);

  return (
    <div
      aria-hidden="true"
      className={`relative flex w-full items-center justify-center overflow-hidden border-b border-zinc-100 transition-colors ${
        compact ? "h-16" : "h-28"
      }`}
      style={buildCanvasBackgroundStyle("grid", { x: 0, y: 0, zoom: 1 }, compact ? 12 : 16)}
    >
      {templateId === "blank" ? (
        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-white/80 text-zinc-400 transition-colors group-hover:border-indigo-400 group-hover:text-indigo-600">
          <Plus className="h-5 w-5" />
        </div>
      ) : (
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="h-full w-full"
          preserveAspectRatio="xMidYMid meet"
        >
          {geometry.lines.map((line, index) => (
            <line
              key={`line-${index}`}
              x1={line.x1}
              y1={line.y1}
              x2={line.x2}
              y2={line.y2}
              stroke={line.stroke}
              strokeWidth={1.6}
              strokeLinecap="round"
              opacity={0.75}
            />
          ))}
          {geometry.boxes.map((box, index) => (
            <g key={`box-${index}`}>
              <rect
                x={box.x}
                y={box.y}
                width={box.w}
                height={box.h}
                rx={box.isText ? 2 : 4}
                fill={box.fill}
                stroke={box.stroke}
                strokeWidth={box.isText ? 0 : 1}
              />
              {!box.isText && box.h >= 16 && (
                <>
                  <rect
                    x={box.x + 4}
                    y={box.y + 5}
                    width={Math.max(8, box.w * 0.55)}
                    height={2.2}
                    rx={1}
                    fill="rgba(24, 24, 27, 0.25)"
                  />
                  {box.h >= 24 && (
                    <rect
                      x={box.x + 4}
                      y={box.y + 10}
                      width={Math.max(6, box.w * 0.72)}
                      height={1.8}
                      rx={1}
                      fill="rgba(24, 24, 27, 0.14)"
                    />
                  )}
                </>
              )}
            </g>
          ))}
        </svg>
      )}
    </div>
  );
}
