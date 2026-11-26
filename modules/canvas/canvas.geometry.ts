import {
  DEFAULT_STICKY_HEIGHT,
  DEFAULT_STICKY_WIDTH,
  MAX_ZOOM,
  MIN_ZOOM,
} from "./canvas.constants";
import type {
  CanvasElementItem,
  ConnectorPayload,
  StrokePayload,
} from "./canvas.schema";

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

export function rectsIntersect(a: WorldBounds, b: WorldBounds): boolean {
  return (
    a.minX <= b.maxX &&
    a.maxX >= b.minX &&
    a.minY <= b.maxY &&
    a.maxY >= b.minY
  );
}

export function getElementBounds(el: CanvasElementItem): WorldBounds | null {
  if (el.payload.kind === "stroke") {
    const pts = el.payload.points;
    if (pts.length < 2) return null;
    const pad = el.payload.strokeWidth / 2 + 4;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < pts.length - 1; i += 2) {
      if (pts[i] - pad < minX) minX = pts[i] - pad;
      if (pts[i + 1] - pad < minY) minY = pts[i + 1] - pad;
      if (pts[i] + pad > maxX) maxX = pts[i] + pad;
      if (pts[i + 1] + pad > maxY) maxY = pts[i + 1] + pad;
    }
    return { minX, minY, maxX, maxY };
  }

  if (el.payload.kind === "connector") {
    const { x1, y1, x2, y2 } = el.payload;
    if (
      x1 === undefined ||
      y1 === undefined ||
      x2 === undefined ||
      y2 === undefined
    ) {
      return null;
    }
    const pad = 10;
    return {
      minX: Math.min(x1, x2) - pad,
      minY: Math.min(y1, y2) - pad,
      maxX: Math.max(x1, x2) + pad,
      maxY: Math.max(y1, y2) + pad,
    };
  }

  if (el.payload.kind === "sticky") {
    const w = el.payload.width || DEFAULT_STICKY_WIDTH;
    const h = el.payload.height || DEFAULT_STICKY_HEIGHT;
    return { minX: el.posX, minY: el.posY, maxX: el.posX + w, maxY: el.posY + h };
  }

  if (el.payload.kind === "text") {
    const lines = Math.max(1, el.payload.content.split("\n").length);
    const estHeight = lines * el.payload.fontSize * 1.4 + 16;
    return {
      minX: el.posX,
      minY: el.posY,
      maxX: el.posX + 220,
      maxY: el.posY + estHeight,
    };
  }

  if (el.payload.kind === "document") {
    return {
      minX: el.posX,
      minY: el.posY,
      maxX: el.posX + 272,
      maxY: el.posY + 165,
    };
  }

  return null;
}

export function getTaskCardBounds(card: {
  posX: number;
  posY: number;
  subtasksCount: number;
}): WorldBounds {
  const estHeight = 160 + card.subtasksCount * 30;
  return {
    minX: card.posX,
    minY: card.posY,
    maxX: card.posX + 316,
    maxY: card.posY + estHeight,
  };
}

export function computeContentBounds(
  elements: CanvasElementItem[],
  taskCards: Array<{ posX: number; posY: number; subtasksCount: number }>,
): WorldBounds | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  const includeBounds = (b: WorldBounds | null) => {
    if (!b) return;
    if (b.minX < minX) minX = b.minX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.maxY > maxY) maxY = b.maxY;
  };

  for (const el of elements) {
    includeBounds(getElementBounds(el));
  }

  for (const card of taskCards) {
    includeBounds(getTaskCardBounds(card));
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
  opacity = 1,
  isSelected = false,
) {
  if (points.length < 2) {
    return;
  }

  const tracePath = () => {
    if (points.length === 2) {
      ctx.beginPath();
      ctx.arc(points[0], points[1], strokeWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);

    if (points.length === 4) {
      ctx.lineTo(points[2], points[3]);
      ctx.stroke();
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
  };

  if (isSelected) {
    ctx.save();
    ctx.strokeStyle = "rgba(79, 70, 229, 0.28)";
    ctx.fillStyle = "rgba(79, 70, 229, 0.28)";
    ctx.lineWidth = strokeWidth + 8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    tracePath();
    ctx.restore();
  }

  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = strokeWidth;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  tracePath();
  ctx.restore();
}

export function drawConnectorArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color = "#4f46e5",
  isSelected = false,
) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const headLen = 12;

  if (isSelected) {
    ctx.save();
    ctx.strokeStyle = "rgba(79, 70, 229, 0.25)";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(
    x2 - headLen * Math.cos(angle - Math.PI / 6),
    y2 - headLen * Math.sin(angle - Math.PI / 6),
  );
  ctx.lineTo(
    x2 - headLen * Math.cos(angle + Math.PI / 6),
    y2 - headLen * Math.sin(angle + Math.PI / 6),
  );
  ctx.closePath();
  ctx.fill();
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

export function hitTestConnector(
  worldX: number,
  worldY: number,
  connector: ConnectorPayload,
  tolerance = 12,
): boolean {
  const { x1, y1, x2, y2 } = connector;
  if (
    x1 === undefined ||
    y1 === undefined ||
    x2 === undefined ||
    y2 === undefined
  ) {
    return false;
  }
  return distanceToSegmentSq(worldX, worldY, x1, y1, x2, y2) <= tolerance * tolerance;
}
