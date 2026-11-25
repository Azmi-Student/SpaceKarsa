import {
  DEFAULT_STICKY_HEIGHT,
  DEFAULT_STICKY_WIDTH,
  MAX_ZOOM,
  MIN_ZOOM,
} from "./canvas.constants";
import type { CanvasElementItem, StrokePayload } from "./canvas.schema";

export interface ViewportState {
  x: number;
  y: number;
  zoom: number;
}

export interface WorldBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

export function computeContentBounds(
  elements: CanvasElementItem[],
  taskCards: Array<{ posX: number; posY: number; subtasksCount: number }>,
): WorldBounds | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const includeRect = (x: number, y: number, width: number, height: number) => {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x + width > maxX) maxX = x + width;
    if (y + height > maxY) maxY = y + height;
  };

  for (const el of elements) {
    if (el.payload.kind === "stroke") {
      const pts = el.payload.points;
      const pad = el.payload.strokeWidth / 2 + 4;
      for (let i = 0; i < pts.length - 1; i += 2) {
        includeRect(pts[i] - pad, pts[i + 1] - pad, pad * 2, pad * 2);
      }
    } else if (el.payload.kind === "sticky") {
      includeRect(
        el.posX,
        el.posY,
        el.payload.width || DEFAULT_STICKY_WIDTH,
        el.payload.height || DEFAULT_STICKY_HEIGHT,
      );
    } else if (el.payload.kind === "text") {
      const lines = Math.max(1, el.payload.content.split("\n").length);
      const estHeight = lines * el.payload.fontSize * 1.4 + 16;
      includeRect(el.posX, el.posY, 220, estHeight);
    } else if (el.payload.kind === "document") {
      includeRect(el.posX, el.posY, 272, 165);
    }
  }

  for (const card of taskCards) {
    const estHeight = 160 + card.subtasksCount * 30;
    includeRect(card.posX, card.posY, 316, estHeight);
  }

  if (!Number.isFinite(minX)) {
    return null;
  }

  return { minX, minY, maxX, maxY };
}

export function screenToWorld(
  screenX: number,
  screenY: number,
  viewport: ViewportState,
): { x: number; y: number } {
  return {
    x: (screenX - viewport.x) / viewport.zoom,
    y: (screenY - viewport.y) / viewport.zoom,
  };
}

export function drawStrokePath(
  ctx: CanvasRenderingContext2D,
  points: number[],
  color: string,
  strokeWidth: number,
) {
  if (points.length < 2) {
    return;
  }

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = strokeWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (points.length === 2) {
    ctx.beginPath();
    ctx.arc(points[0], points[1], strokeWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);

  if (points.length === 4) {
    ctx.lineTo(points[2], points[3]);
    ctx.stroke();
    ctx.restore();
    return;
  }

  for (let i = 2; i < points.length - 2; i += 2) {
    const midX = (points[i] + points[i + 2]) / 2;
    const midY = (points[i + 1] + points[i + 3]) / 2;
    ctx.quadraticCurveTo(points[i], points[i + 1], midX, midY);
  }

  const lastX = points[points.length - 2];
  const lastY = points[points.length - 1];
  ctx.lineTo(lastX, lastY);
  ctx.stroke();
  ctx.restore();
}

function distanceToSegmentSq(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;

  if (lenSq === 0) {
    const ex = px - x1;
    const ey = py - y1;
    return ex * ex + ey * ey;
  }

  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  const ex = px - projX;
  const ey = py - projY;
  return ex * ex + ey * ey;
}

export function hitTestStroke(
  worldX: number,
  worldY: number,
  stroke: StrokePayload,
  tolerance = 10,
): boolean {
  const { points, strokeWidth } = stroke;
  const threshold = Math.max(tolerance, strokeWidth / 2 + 6);
  const thresholdSq = threshold * threshold;

  if (points.length === 2) {
    const dx = worldX - points[0];
    const dy = worldY - points[1];
    return dx * dx + dy * dy <= thresholdSq;
  }

  for (let i = 0; i < points.length - 2; i += 2) {
    if (
      distanceToSegmentSq(
        worldX,
        worldY,
        points[i],
        points[i + 1],
        points[i + 2],
        points[i + 3],
      ) <= thresholdSq
    ) {
      return true;
    }
  }

  return false;
}
