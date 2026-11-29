import {
  DEFAULT_STICKY_HEIGHT,
  DEFAULT_STICKY_WIDTH,
  isStickyPresetColor,
  resolveStickyVisualStyle,
} from "./canvas.constants";
import {
  computeContentBounds,
  drawConnectorArrow,
  drawStrokePath,
  resolveConnectorEndpoints,
  type TaskCardBoundInput,
} from "./canvas.geometry";
import type { CanvasElementItem, StickyPresetColor } from "./canvas.schema";
import {
  formatTaskDeadline,
  TASK_STATUS_META,
} from "@/modules/tasks/tasks.presenter";
import type { TaskCardItem } from "@/modules/tasks/tasks.schema";

const STICKY_EXPORT_PALETTE: Record<
  StickyPresetColor,
  { bg: string; border: string; text: string }
> = {
  amber: { bg: "#fffbeb", border: "#fde68a", text: "#451a03" },
  emerald: { bg: "#ecfdf5", border: "#a7f3d0", text: "#022c22" },
  sky: { bg: "#f0f9ff", border: "#bae6fd", text: "#082f49" },
  rose: { bg: "#fff1f2", border: "#fecdd3", text: "#4c0519" },
  indigo: { bg: "#eef2ff", border: "#c7d2fe", text: "#1e1b4b" },
};

function drawWrappedLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines?: number,
  align: CanvasTextAlign = "left",
): number {
  const paragraphs = text.split("\n");
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para.trim()) {
      lines.push("");
      continue;
    }
    const words = para.split(" ");
    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth || !current) {
        current = candidate;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }

  const finalLines =
    maxLines !== undefined ? lines.slice(0, maxLines) : lines;
  const drawX =
    align === "center"
      ? x + maxWidth / 2
      : align === "right"
        ? x + maxWidth
        : x;

  ctx.textAlign = align;
  ctx.textBaseline = "top";
  finalLines.forEach((line, index) => {
    ctx.fillText(line, drawX, y + index * lineHeight);
  });

  return finalLines.length * lineHeight;
}

export function exportCanvasToPng(options: {
  title: string;
  elements: CanvasElementItem[];
  taskCards: TaskCardItem[];
  showGrid: boolean;
}): boolean {
  const { title, elements, taskCards, showGrid } = options;

  const taskBoundsList: TaskCardBoundInput[] = taskCards.map((card) => ({
    id: card.id,
    posX: card.posX,
    posY: card.posY,
    subtasksCount: card.subtasks.length,
  }));

  const bounds = computeContentBounds(elements, taskBoundsList);
  if (!bounds) return false;

  const pad = 64;
  const worldW = Math.max(360, bounds.maxX - bounds.minX + pad * 2);
  const worldH = Math.max(240, bounds.maxY - bounds.minY + pad * 2);
  const maxDim = 4096;
  const scale = Math.min(2, maxDim / Math.max(worldW, worldH));

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(worldW * scale);
  canvas.height = Math.round(worldH * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;

  // Clean light background
  ctx.fillStyle = "#fafafa";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.scale(scale, scale);

  // Optional dot grid
  if (showGrid) {
    ctx.fillStyle = "rgba(161, 161, 170, 0.34)";
    for (let gx = 16; gx < worldW; gx += 22) {
      for (let gy = 16; gy < worldH; gy += 22) {
        ctx.beginPath();
        ctx.arc(gx, gy, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.save();
  ctx.translate(-bounds.minX + pad, -bounds.minY + pad);

  // 1. Connectors behind cards
  for (const el of elements) {
    if (el.payload.kind !== "connector") continue;
    const resolved = resolveConnectorEndpoints(
      el.payload,
      elements,
      taskBoundsList,
    );
    if (!resolved) continue;
    drawConnectorArrow(
      ctx,
      resolved.x1,
      resolved.y1,
      resolved.x2,
      resolved.y2,
      el.payload.color ?? "#4f46e5",
      false,
      el.payload.label,
    );
  }

  // 2. Sticky notes, texts, and document cards
  for (const el of elements) {
    if (el.payload.kind === "sticky") {
      const w = el.payload.width || DEFAULT_STICKY_WIDTH;
      const h = el.payload.height || DEFAULT_STICKY_HEIGHT;
      let bg = "#fffbeb";
      let border = "#fde68a";
      let textColor = "#451a03";

      if (isStickyPresetColor(el.payload.color)) {
        const preset = STICKY_EXPORT_PALETTE[el.payload.color];
        bg = preset.bg;
        border = preset.border;
        textColor = preset.text;
      } else {
        const visual = resolveStickyVisualStyle(el.payload.color);
        bg = el.payload.color;
        border = String(visual.containerStyle?.borderColor ?? "rgba(24,24,27,0.16)");
        textColor = visual.textClass === "text-white" ? "#ffffff" : "#18181b";
      }

      ctx.save();
      ctx.fillStyle = bg;
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(el.posX, el.posY, w, h, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = textColor;
      ctx.font = "400 14px ui-sans-serif, system-ui, -apple-system, sans-serif";
      drawWrappedLines(
        ctx,
        el.payload.content,
        el.posX + 14,
        el.posY + 26,
        w - 28,
        21,
      );
      ctx.restore();
    } else if (el.payload.kind === "text") {
      const fontSize = el.payload.fontSize;
      const weight = el.payload.bold ? "700" : "500";
      const italic = el.payload.italic ? "italic " : "";
      const align = el.payload.align ?? "left";
      ctx.save();
      ctx.font = `${italic}${weight} ${fontSize}px ui-sans-serif, system-ui, -apple-system, sans-serif`;
      const rawLines = (el.payload.content || "").split("\n");
      const maxLineW = Math.min(
        760,
        Math.max(
          140,
          ...rawLines.map((line) => ctx.measureText(line).width + 8),
        ),
      );
      const lineHeight = fontSize * 1.35;
      const estH = Math.max(1, rawLines.length) * lineHeight;

      if (el.payload.backgroundColor) {
        ctx.fillStyle = el.payload.backgroundColor;
        ctx.strokeStyle = "rgba(24, 24, 27, 0.1)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(el.posX, el.posY, maxLineW + 24, estH + 16, 8);
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = el.payload.color;
      drawWrappedLines(
        ctx,
        el.payload.content,
        el.posX + (el.payload.backgroundColor ? 12 : 8),
        el.posY + (el.payload.backgroundColor ? 8 : 6),
        maxLineW,
        lineHeight,
        undefined,
        align,
      );
      ctx.restore();
    } else if (el.payload.kind === "document") {
      ctx.save();
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#e4e4e7";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(el.posX, el.posY, 272, 112, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#18181b";
      ctx.font = "600 13px ui-sans-serif, system-ui, -apple-system, sans-serif";
      drawWrappedLines(
        ctx,
        el.payload.fileName,
        el.posX + 16,
        el.posY + 20,
        240,
        18,
        2,
      );
      ctx.fillStyle = "#71717a";
      ctx.font = "400 11px ui-sans-serif, system-ui, -apple-system, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(
        `${el.payload.fileKind === "pdf" ? "PDF" : "Teks"} · ${el.payload.pageCount} halaman`,
        el.posX + 16,
        el.posY + 64,
      );
      ctx.restore();
    }
  }

  // 3. Task Cards
  for (const card of taskCards) {
    const cardW = 316;
    const cardH = 136 + card.subtasks.length * 26;
    const completed = card.subtasks.filter((s) => s.done).length;
    const total = card.subtasks.length;
    const pct = total > 0 ? completed / total : 0;
    const statusLabel = TASK_STATUS_META[card.status].label;

    ctx.save();
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#e4e4e7";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(card.posX, card.posY, cardW, cardH, 12);
    ctx.fill();
    ctx.stroke();

    // Top badges
    let badgeX = card.posX + 16;
    ctx.font = "500 11px ui-sans-serif, system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    if (card.courseTag) {
      const tagW = Math.min(130, ctx.measureText(card.courseTag).width + 14);
      ctx.fillStyle = "#eef2ff";
      ctx.beginPath();
      ctx.roundRect(badgeX, card.posY + 16, tagW, 20, 6);
      ctx.fill();
      ctx.fillStyle = "#4338ca";
      ctx.fillText(card.courseTag, badgeX + 7, card.posY + 26);
      badgeX += tagW + 6;
    }

    const stW = ctx.measureText(statusLabel).width + 14;
    ctx.fillStyle =
      card.status === "done"
        ? "#ecfdf5"
        : card.status === "in_progress"
          ? "#fffbeb"
          : "#f4f4f5";
    ctx.beginPath();
    ctx.roundRect(badgeX, card.posY + 16, stW, 20, 6);
    ctx.fill();
    ctx.fillStyle =
      card.status === "done"
        ? "#047857"
        : card.status === "in_progress"
          ? "#b45309"
          : "#3f3f46";
    ctx.fillText(statusLabel, badgeX + 7, card.posY + 26);

    if (card.deadline) {
      ctx.fillStyle = card.status === "done" ? "#047857" : "#b45309";
      ctx.textAlign = "right";
      ctx.fillText(
        formatTaskDeadline(card.deadline),
        card.posX + cardW - 16,
        card.posY + 26,
      );
    }

    // Title
    ctx.fillStyle = card.status === "done" ? "#a1a1aa" : "#18181b";
    ctx.font = "600 14px ui-sans-serif, system-ui, -apple-system, sans-serif";
    drawWrappedLines(
      ctx,
      card.title,
      card.posX + 16,
      card.posY + 46,
      cardW - 32,
      19,
      2,
    );

    // Progress bar
    ctx.fillStyle = "#f4f4f5";
    ctx.beginPath();
    ctx.roundRect(card.posX + 16, card.posY + 94, cardW - 32, 6, 999);
    ctx.fill();
    if (pct > 0) {
      ctx.fillStyle = card.status === "done" ? "#059669" : "#4f46e5";
      ctx.beginPath();
      ctx.roundRect(
        card.posX + 16,
        card.posY + 94,
        (cardW - 32) * pct,
        6,
        999,
      );
      ctx.fill();
    }

    // Subtasks
    ctx.font = "400 12px ui-sans-serif, system-ui, -apple-system, sans-serif";
    card.subtasks.forEach((sub, idx) => {
      const sy = card.posY + 114 + idx * 25;
      ctx.fillStyle = sub.done ? "#059669" : "#ffffff";
      ctx.strokeStyle = sub.done ? "#059669" : "#d4d4d8";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(card.posX + 16, sy, 14, 14, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = sub.done ? "#a1a1aa" : "#3f3f46";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      const label =
        sub.text.length > 38 ? `${sub.text.slice(0, 38)}…` : sub.text;
      ctx.fillText(label, card.posX + 38, sy + 1);
    });

    ctx.restore();
  }

  // 4. Pen & Stabilo strokes on top
  for (const el of elements) {
    if (el.payload.kind !== "stroke") continue;
    drawStrokePath(
      ctx,
      el.payload.points,
      el.payload.color,
      el.payload.strokeWidth,
      el.payload.opacity ?? 1,
    );
  }

  ctx.restore();

  const safeSlug =
    title
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "spacekarsa-canvas";

  const link = document.createElement("a");
  link.download = `${safeSlug}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
  return true;
}
