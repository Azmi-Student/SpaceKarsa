import {
  DEFAULT_STICKY_HEIGHT,
  DEFAULT_STICKY_WIDTH,
  MAX_ZOOM,
  MIN_ZOOM,
} from "./canvas.constants";
import type {
  CanvasElementItem,
  ConnectorArrowHeads,
  ConnectorCurve,
  ConnectorLineStyle,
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

export interface TaskCardBoundInput {
  id: string;
  posX: number;
  posY: number;
  subtasksCount: number;
}

export interface ConnectorEndpoints {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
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

export function getElementBounds(
  el: CanvasElementItem,
  allElements?: CanvasElementItem[],
  taskCards?: TaskCardBoundInput[],
): WorldBounds | null {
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
    const resolved =
      allElements && taskCards
        ? resolveConnectorEndpoints(el.payload, allElements, taskCards)
        : el.payload.x1 !== undefined &&
            el.payload.y1 !== undefined &&
            el.payload.x2 !== undefined &&
            el.payload.y2 !== undefined
          ? {
              x1: el.payload.x1,
              y1: el.payload.y1,
              x2: el.payload.x2,
              y2: el.payload.y2,
            }
          : null;
    if (!resolved) return null;
    const pad = 10;
    return {
      minX: Math.min(resolved.x1, resolved.x2) - pad,
      minY: Math.min(resolved.y1, resolved.y2) - pad,
      maxX: Math.max(resolved.x1, resolved.x2) + pad,
      maxY: Math.max(resolved.y1, resolved.y2) + pad,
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
    const estWidth = Math.min(
      780,
      Math.max(180, el.payload.content.length * el.payload.fontSize * 0.55 + 32),
    );
    return {
      minX: el.posX,
      minY: el.posY,
      maxX: el.posX + estWidth,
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

export function findConnectableNodeBoundsById(
  nodeId: string,
  elements: CanvasElementItem[],
  taskCards: TaskCardBoundInput[],
): WorldBounds | null {
  const el = elements.find(
    (item) =>
      item.id === nodeId &&
      (item.payload.kind === "sticky" ||
        item.payload.kind === "text" ||
        item.payload.kind === "document"),
  );
  if (el) {
    return getElementBounds(el);
  }

  const card = taskCards.find((item) => item.id === nodeId);
  if (card) {
    return getTaskCardBounds(card);
  }

  return null;
}

export function findConnectableNodeAtPoint(
  worldX: number,
  worldY: number,
  elements: CanvasElementItem[],
  taskCards: TaskCardBoundInput[],
  padding = 14,
): { id: string; bounds: WorldBounds } | null {
  for (let i = taskCards.length - 1; i >= 0; i -= 1) {
    const card = taskCards[i];
    const bounds = getTaskCardBounds(card);
    if (
      worldX >= bounds.minX - padding &&
      worldX <= bounds.maxX + padding &&
      worldY >= bounds.minY - padding &&
      worldY <= bounds.maxY + padding
    ) {
      return { id: card.id, bounds };
    }
  }

  for (let i = elements.length - 1; i >= 0; i -= 1) {
    const el = elements[i];
    if (
      el.payload.kind !== "sticky" &&
      el.payload.kind !== "text" &&
      el.payload.kind !== "document"
    ) {
      continue;
    }
    const bounds = getElementBounds(el);
    if (
      bounds &&
      worldX >= bounds.minX - padding &&
      worldX <= bounds.maxX + padding &&
      worldY >= bounds.minY - padding &&
      worldY <= bounds.maxY + padding
    ) {
      return { id: el.id, bounds };
    }
  }

  return null;
}

export function computeRectEdgeAnchor(
  bounds: WorldBounds,
  targetX: number,
  targetY: number,
  gap = 5,
): { x: number; y: number } {
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cy = (bounds.minY + bounds.maxY) / 2;
  const halfW = (bounds.maxX - bounds.minX) / 2 + gap;
  const halfH = (bounds.maxY - bounds.minY) / 2 + gap;

  const dx = targetX - cx;
  const dy = targetY - cy;

  if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) {
    return { x: cx, y: bounds.maxY + gap };
  }

  const scaleX = Math.abs(dx) > 0.001 ? halfW / Math.abs(dx) : Infinity;
  const scaleY = Math.abs(dy) > 0.001 ? halfH / Math.abs(dy) : Infinity;
  const scale = Math.min(scaleX, scaleY);

  return {
    x: cx + dx * scale,
    y: cy + dy * scale,
  };
}

export function resolveConnectorEndpoints(
  connector: ConnectorPayload,
  elements: CanvasElementItem[],
  taskCards: TaskCardBoundInput[],
): ConnectorEndpoints | null {
  const fromBounds = connector.fromElementId
    ? findConnectableNodeBoundsById(connector.fromElementId, elements, taskCards)
    : null;
  const toBounds = connector.toElementId
    ? findConnectableNodeBoundsById(connector.toElementId, elements, taskCards)
    : null;

  if (fromBounds && toBounds) {
    const fromCenterX = (fromBounds.minX + fromBounds.maxX) / 2;
    const fromCenterY = (fromBounds.minY + fromBounds.maxY) / 2;
    const toCenterX = (toBounds.minX + toBounds.maxX) / 2;
    const toCenterY = (toBounds.minY + toBounds.maxY) / 2;

    const start = computeRectEdgeAnchor(fromBounds, toCenterX, toCenterY, 4);
    const end = computeRectEdgeAnchor(toBounds, fromCenterX, fromCenterY, 6);
    return { x1: start.x, y1: start.y, x2: end.x, y2: end.y };
  }

  if (
    fromBounds &&
    connector.x2 !== undefined &&
    connector.y2 !== undefined
  ) {
    const start = computeRectEdgeAnchor(
      fromBounds,
      connector.x2,
      connector.y2,
      4,
    );
    return { x1: start.x, y1: start.y, x2: connector.x2, y2: connector.y2 };
  }

  if (toBounds && connector.x1 !== undefined && connector.y1 !== undefined) {
    const end = computeRectEdgeAnchor(toBounds, connector.x1, connector.y1, 6);
    return { x1: connector.x1, y1: connector.y1, x2: end.x, y2: end.y };
  }

  if (
    connector.x1 !== undefined &&
    connector.y1 !== undefined &&
    connector.x2 !== undefined &&
    connector.y2 !== undefined
  ) {
    return {
      x1: connector.x1,
      y1: connector.y1,
      x2: connector.x2,
      y2: connector.y2,
    };
  }

  return null;
}

export function computeContentBounds(
  elements: CanvasElementItem[],
  taskCards: TaskCardBoundInput[],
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
    includeBounds(getElementBounds(el, elements, taskCards));
  }

  for (const card of taskCards) {
    includeBounds(getTaskCardBounds(card));
  }

  if (!Number.isFinite(minX)) {
    return null;
  }

  return { minX, minY, maxX, maxY };
}

export function getNextSideBySideOrigin(
  elements: CanvasElementItem[],
  taskCards: TaskCardBoundInput[],
  options?: { gap?: number; grid?: number; defaultX?: number; defaultY?: number },
): { x: number; y: number } {
  const gap = options?.gap ?? 144;
  const grid = options?.grid ?? 24;
  const defaultX = options?.defaultX ?? 120;
  const defaultY = options?.defaultY ?? 72;

  const existingBounds = computeContentBounds(elements, taskCards);
  if (!existingBounds) {
    return { x: defaultX, y: defaultY };
  }

  const snap = (value: number) => Math.round(value / grid) * grid;
  return {
    x: snap(existingBounds.maxX + gap),
    y: snap(existingBounds.minY),
  };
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

export interface ConnectorDrawOptions {
  curve?: ConnectorCurve;
  lineStyle?: ConnectorLineStyle;
  arrowHeads?: ConnectorArrowHeads;
}

function drawArrowHeadTriangle(
  ctx: CanvasRenderingContext2D,
  tipX: number,
  tipY: number,
  angle: number,
  headLen = 12,
): void {
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(
    tipX - headLen * Math.cos(angle - Math.PI / 6),
    tipY - headLen * Math.sin(angle - Math.PI / 6),
  );
  ctx.lineTo(
    tipX - headLen * Math.cos(angle + Math.PI / 6),
    tipY - headLen * Math.sin(angle + Math.PI / 6),
  );
  ctx.closePath();
  ctx.fill();
}

function buildConnectorPathData(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  curve: ConnectorCurve,
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const horizontal = Math.abs(dx) >= Math.abs(dy);

  if (curve === "curved") {
    const c1x = horizontal ? x1 + dx * 0.5 : x1;
    const c1y = horizontal ? y1 : y1 + dy * 0.5;
    const c2x = horizontal ? x2 - dx * 0.5 : x2;
    const c2y = horizontal ? y2 : y2 - dy * 0.5;

    const endAngle = Math.atan2(y2 - c2y, x2 - c2x) || Math.atan2(dy, dx);
    const startAngle = Math.atan2(y1 - c1y, x1 - c1x) || Math.atan2(-dy, -dx);
    const midX = 0.125 * x1 + 0.375 * c1x + 0.375 * c2x + 0.125 * x2;
    const midY = 0.125 * y1 + 0.375 * c1y + 0.375 * c2y + 0.125 * y2;

    const trace = (ctx: CanvasRenderingContext2D) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, x2, y2);
    };

    const samplePts: Array<[number, number]> = [];
    for (let i = 0; i <= 12; i += 1) {
      const t = i / 12;
      const mt = 1 - t;
      const sx =
        mt * mt * mt * x1 +
        3 * mt * mt * t * c1x +
        3 * mt * t * t * c2x +
        t * t * t * x2;
      const sy =
        mt * mt * mt * y1 +
        3 * mt * mt * t * c1y +
        3 * mt * t * t * c2y +
        t * t * t * y2;
      samplePts.push([sx, sy]);
    }

    return { trace, startAngle, endAngle, midX, midY, samplePts };
  }

  if (curve === "elbow") {
    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2;
    const pts: Array<[number, number]> = horizontal
      ? [
          [x1, y1],
          [midX, y1],
          [midX, y2],
          [x2, y2],
        ]
      : [
          [x1, y1],
          [x1, midY],
          [x2, midY],
          [x2, y2],
        ];

    const endAngle = horizontal
      ? dx >= 0
        ? 0
        : Math.PI
      : dy >= 0
        ? Math.PI / 2
        : -Math.PI / 2;
    const startAngle = horizontal
      ? dx >= 0
        ? Math.PI
        : 0
      : dy >= 0
        ? -Math.PI / 2
        : Math.PI / 2;

    const trace = (ctx: CanvasRenderingContext2D) => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i += 1) {
        ctx.lineTo(pts[i][0], pts[i][1]);
      }
    };

    return { trace, startAngle, endAngle, midX, midY, samplePts: pts };
  }

  const angle = Math.atan2(dy, dx);
  const trace = (ctx: CanvasRenderingContext2D) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  };
  return {
    trace,
    startAngle: angle + Math.PI,
    endAngle: angle,
    midX: (x1 + x2) / 2,
    midY: (y1 + y2) / 2,
    samplePts: [
      [x1, y1] as [number, number],
      [x2, y2] as [number, number],
    ],
  };
}

export function drawConnectorArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color = "#4f46e5",
  isSelected = false,
  label?: string,
  options?: ConnectorDrawOptions,
): void {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 2) return;

  const curve: ConnectorCurve = options?.curve ?? "straight";
  const lineStyle: ConnectorLineStyle = options?.lineStyle ?? "solid";
  const arrowHeads: ConnectorArrowHeads = options?.arrowHeads ?? "end";
  const headLen = 12;

  const { trace, startAngle, endAngle, midX, midY } = buildConnectorPathData(
    x1,
    y1,
    x2,
    y2,
    curve,
  );

  if (isSelected) {
    ctx.save();
    ctx.strokeStyle = "rgba(79, 70, 229, 0.25)";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    trace(ctx);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (lineStyle === "dashed") {
    ctx.setLineDash([8, 6]);
  } else if (lineStyle === "dotted") {
    ctx.setLineDash([2, 6]);
  }

  trace(ctx);
  ctx.stroke();

  ctx.setLineDash([]);
  if (arrowHeads === "end" || arrowHeads === "both") {
    drawArrowHeadTriangle(ctx, x2, y2, endAngle, headLen);
  }
  if (arrowHeads === "both") {
    drawArrowHeadTriangle(ctx, x1, y1, startAngle, headLen);
  }

  const trimmedLabel = label?.trim();
  if (trimmedLabel) {
    ctx.font = "500 12px ui-sans-serif, system-ui, -apple-system, sans-serif";
    const textWidth = ctx.measureText(trimmedLabel).width;
    const padX = 8;
    const pillW = textWidth + padX * 2;
    const pillH = 22;
    const rx = midX - pillW / 2;
    const ry = midY - pillH / 2;

    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = isSelected ? "#4f46e5" : "#e4e4e7";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(rx, ry, pillW, pillH, 999);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#27272a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(trimmedLabel, midX, midY + 0.5);
  }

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

export function hitTestConnectorEndpoints(
  worldX: number,
  worldY: number,
  endpoints: ConnectorEndpoints,
  tolerance = 12,
  curve: ConnectorCurve = "straight",
): boolean {
  const { samplePts } = buildConnectorPathData(
    endpoints.x1,
    endpoints.y1,
    endpoints.x2,
    endpoints.y2,
    curve,
  );
  const thresholdSq = tolerance * tolerance;
  for (let i = 0; i < samplePts.length - 1; i += 1) {
    if (
      distanceToSegmentSq(
        worldX,
        worldY,
        samplePts[i][0],
        samplePts[i][1],
        samplePts[i + 1][0],
        samplePts[i + 1][1],
      ) <= thresholdSq
    ) {
      return true;
    }
  }
  return false;
}
