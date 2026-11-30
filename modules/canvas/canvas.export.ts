import {
  DEFAULT_STICKY_HEIGHT,
  DEFAULT_STICKY_WIDTH,
  isStickyPresetColor,
  resolveStickyAccentHex,
  resolveStickyVisualStyle,
  STICKY_STYLE_MAP,
  type CanvasBgPattern,
} from "./canvas.constants";
import {
  computeContentBounds,
  drawConnectorArrow,
  drawStrokePath,
  resolveConnectorEndpoints,
  type TaskCardBoundInput,
} from "./canvas.geometry";
import type { CanvasElementItem } from "./canvas.schema";
import type { Locale } from "@/lib/i18n/types";
import {
  formatTaskDeadline,
  getTaskStatusLabel,
} from "@/modules/tasks/tasks.presenter";
import type { TaskCardItem } from "@/modules/tasks/tasks.schema";
import type { WorkspaceMemberSummary } from "@/modules/workspaces/workspaces.schema";

export interface WorkspaceExportOptions {
  title: string;
  elements: CanvasElementItem[];
  taskCards: TaskCardItem[];
  members?: WorkspaceMemberSummary[];
  bgPattern: CanvasBgPattern;
  locale?: Locale;
}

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

function toSafeFileSlug(title: string): string {
  return (
    title
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "spacekarsa-canvas"
  );
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDocTypeLabel(
  docType: "task" | "material",
  locale: Locale = "en",
): string {
  if (locale === "id") {
    return docType === "task" ? "Soal / Tugas" : "Materi Kuliah";
  }
  return docType === "task" ? "Assignment / Task" : "Lecture Material";
}

function formatExportTimestamp(locale: Locale = "en"): string {
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date());
}

export function renderCanvasToDataUrl(
  options: WorkspaceExportOptions,
): string | null {
  const { elements, taskCards, bgPattern, locale = "en" } = options;

  const taskBoundsList: TaskCardBoundInput[] = taskCards.map((card) => ({
    id: card.id,
    posX: card.posX,
    posY: card.posY,
    subtasksCount: card.subtasks.length,
  }));

  const bounds = computeContentBounds(elements, taskBoundsList);
  if (!bounds) return null;

  const pad = 64;
  const worldW = Math.max(360, bounds.maxX - bounds.minX + pad * 2);
  const worldH = Math.max(240, bounds.maxY - bounds.minY + pad * 2);
  const maxDim = 4096;
  const scale = Math.min(2, maxDim / Math.max(worldW, worldH));

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(worldW * scale);
  canvas.height = Math.round(worldH * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Clean warm paper background matching active SpaceKarsa pattern
  ctx.fillStyle = bgPattern === "ruled" ? "#fdfcf8" : "#fbfbfa";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.scale(scale, scale);

  if (bgPattern === "grid") {
    const minor = 24;
    const major = minor * 5;
    ctx.lineWidth = 1;

    ctx.strokeStyle = "rgba(113, 113, 122, 0.08)";
    ctx.beginPath();
    for (let gx = minor; gx < worldW; gx += minor) {
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, worldH);
    }
    for (let gy = minor; gy < worldH; gy += minor) {
      ctx.moveTo(0, gy);
      ctx.lineTo(worldW, gy);
    }
    ctx.stroke();

    ctx.strokeStyle = "rgba(79, 70, 229, 0.085)";
    ctx.beginPath();
    for (let gx = major; gx < worldW; gx += major) {
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, worldH);
    }
    for (let gy = major; gy < worldH; gy += major) {
      ctx.moveTo(0, gy);
      ctx.lineTo(worldW, gy);
    }
    ctx.stroke();
  } else if (bgPattern === "ruled") {
    ctx.strokeStyle = "rgba(113, 113, 122, 0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let gy = 32; gy < worldH; gy += 32) {
      ctx.moveTo(0, gy);
      ctx.lineTo(worldW, gy);
    }
    ctx.stroke();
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
      {
        curve: el.payload.curve,
        lineStyle: el.payload.lineStyle,
        arrowHeads: el.payload.arrowHeads,
      },
    );
  }

  // 2. Sticky notes, texts, and document cards
  for (const el of elements) {
    if (el.payload.kind === "sticky") {
      const w = el.payload.width || DEFAULT_STICKY_WIDTH;
      const h = el.payload.height || DEFAULT_STICKY_HEIGHT;
      const variant = el.payload.variant ?? "classic";
      const isCard = variant === "card";
      const isPill = variant === "pill";
      const radius = isPill ? Math.min(32, h / 2) : 12;

      let bg = "#fffbeb";
      let border = "#fde68a";
      let textColor = "#451a03";

      if (isCard) {
        bg = "#ffffff";
        border = "#e4e4e7";
        textColor = "#27272a";
      } else if (isStickyPresetColor(el.payload.color)) {
        const preset = STICKY_STYLE_MAP[el.payload.color];
        bg = preset.exportBgHex;
        border = preset.exportBorderHex;
        textColor = preset.exportTextHex;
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
      ctx.roundRect(el.posX, el.posY, w, h, radius);
      ctx.fill();
      ctx.stroke();

      if (isCard) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(el.posX, el.posY, w, h, radius);
        ctx.clip();
        ctx.fillStyle = resolveStickyAccentHex(el.payload.color);
        ctx.fillRect(el.posX, el.posY, 4, h);
        ctx.restore();
      }

      ctx.fillStyle = textColor;
      ctx.font = `${isPill ? "500" : "400"} 14px ui-sans-serif, system-ui, -apple-system, sans-serif`;
      drawWrappedLines(
        ctx,
        el.payload.content,
        el.posX + (isPill ? 20 : 14),
        el.posY + (isPill ? 20 : 26),
        w - (isPill ? 40 : 28),
        21,
        undefined,
        isPill ? "center" : "left",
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
        locale === "id"
          ? `${el.payload.fileKind === "pdf" ? "PDF" : "Teks"} · ${el.payload.pageCount} halaman`
          : `${el.payload.fileKind === "pdf" ? "PDF" : "Text"} · ${el.payload.pageCount} ${el.payload.pageCount === 1 ? "page" : "pages"}`,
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
    const statusLabel = getTaskStatusLabel(card.status, locale);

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
        formatTaskDeadline(card.deadline, locale),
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

  return canvas.toDataURL("image/png");
}

export function exportCanvasToPng(options: WorkspaceExportOptions): boolean {
  const dataUrl = renderCanvasToDataUrl(options);
  if (!dataUrl) return false;

  const link = document.createElement("a");
  link.download = `${toSafeFileSlug(options.title)}.png`;
  link.href = dataUrl;
  link.click();
  return true;
}

function sortByVisualReadingOrder<T extends { posX: number; posY: number }>(
  items: T[],
): T[] {
  return [...items].sort((a, b) => {
    const rowDiff = Math.round(a.posY / 120) - Math.round(b.posY / 120);
    return rowDiff !== 0 ? rowDiff : a.posX - b.posX;
  });
}

export function buildWorkspaceMarkdown(
  options: WorkspaceExportOptions,
): string {
  const { title, elements, taskCards, members = [], locale = "en" } = options;
  const isId = locale === "id";
  const lines: string[] = [];

  lines.push(`# ${title.trim() || (isId ? "Kanvas SpaceKarsa" : "SpaceKarsa Canvas")}`);
  lines.push("");
  lines.push(
    `- **${isId ? "Diekspor" : "Exported"}:** ${formatExportTimestamp(locale)} WIB`,
  );
  if (members.length > 0) {
    lines.push(
      `- **${isId ? "Anggota" : "Members"} (${members.length}):** ${members.map((m) => m.name).join(", ")}`,
    );
  }
  lines.push("");

  // 1. Actionable Task Cards
  if (taskCards.length > 0) {
    lines.push(isId ? "## Daftar Tugas" : "## Task List");
    lines.push("");

    const sortedTasks = sortByVisualReadingOrder(taskCards);
    for (const card of sortedTasks) {
      const statusLabel = getTaskStatusLabel(card.status, locale);
      const metaParts: string[] = [`Status: **${statusLabel}**`];
      if (card.courseTag) {
        metaParts.push(
          `${isId ? "Mata Kuliah" : "Course"}: \`${card.courseTag}\``,
        );
      }
      if (card.deadline) {
        metaParts.push(
          `Deadline: ${formatTaskDeadline(card.deadline, locale)}`,
        );
      }

      lines.push(`### ${card.title}`);
      lines.push(metaParts.join(" · "));
      lines.push("");

      if (card.subtasks.length > 0) {
        for (const sub of card.subtasks) {
          const check = sub.done ? "x" : " ";
          const assignee = sub.assigneeName ? ` *(@${sub.assigneeName})*` : "";
          lines.push(`- [${check}] ${sub.text}${assignee}`);
        }
        lines.push("");
      }
    }
  }

  // 2. Sticky Notes & Text blocks
  const noteNodes = sortByVisualReadingOrder(
    elements.filter(
      (
        el,
      ): el is CanvasElementItem & {
        payload: Extract<
          CanvasElementItem["payload"],
          { kind: "sticky" | "text" }
        >;
      } =>
        (el.payload.kind === "sticky" || el.payload.kind === "text") &&
        el.payload.content.trim().length > 0,
    ),
  );

  if (noteNodes.length > 0) {
    lines.push(isId ? "## Catatan & Ide Kanvas" : "## Canvas Notes & Ideas");
    lines.push("");
    for (const node of noteNodes) {
      const text = node.payload.content.trim();
      if (node.payload.kind === "text" && node.payload.fontSize >= 24) {
        lines.push(`### ${text.replace(/\n+/g, " ")}`);
      } else {
        const quoted = text
          .split("\n")
          .map((line) => (line.trim() ? `> ${line}` : ">"))
          .join("\n");
        lines.push(quoted);
      }
      lines.push("");
    }
  }

  // 3. Documents
  const docNodes = sortByVisualReadingOrder(
    elements.filter(
      (
        el,
      ): el is CanvasElementItem & {
        payload: Extract<CanvasElementItem["payload"], { kind: "document" }>;
      } => el.payload.kind === "document",
    ),
  );

  if (docNodes.length > 0) {
    lines.push(isId ? "## Dokumen Terlampir" : "## Attached Documents");
    lines.push("");
    for (const doc of docNodes) {
      const docTypeLabel = formatDocTypeLabel(doc.payload.docType, locale);
      const pageLabel = isId
        ? `${doc.payload.pageCount} halaman`
        : `${doc.payload.pageCount} ${doc.payload.pageCount === 1 ? "page" : "pages"}`;
      lines.push(
        `- **${doc.payload.fileName}** (${docTypeLabel}, ${pageLabel})`,
      );
    }
    lines.push("");
  }

  return `${lines.join("\n").trim()}\n`;
}

export function exportWorkspaceToMarkdown(
  options: WorkspaceExportOptions,
): boolean {
  if (options.elements.length === 0 && options.taskCards.length === 0) {
    return false;
  }

  const markdown = buildWorkspaceMarkdown(options);
  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.download = `${toSafeFileSlug(options.title)}.md`;
  link.href = url;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

export async function copyWorkspaceMarkdown(
  options: WorkspaceExportOptions,
): Promise<boolean> {
  if (options.elements.length === 0 && options.taskCards.length === 0) {
    return false;
  }
  if (!navigator.clipboard) return false;
  try {
    await navigator.clipboard.writeText(buildWorkspaceMarkdown(options));
    return true;
  } catch {
    return false;
  }
}

export function exportWorkspaceToPdfPrint(
  options: WorkspaceExportOptions,
): boolean {
  const { title, elements, taskCards, members = [], locale = "en" } = options;
  const isId = locale === "id";
  if (elements.length === 0 && taskCards.length === 0) return false;

  const canvasDataUrl = renderCanvasToDataUrl(options);
  const sortedTasks = sortByVisualReadingOrder(taskCards);
  const noteNodes = sortByVisualReadingOrder(
    elements.filter(
      (
        el,
      ): el is CanvasElementItem & {
        payload: Extract<
          CanvasElementItem["payload"],
          { kind: "sticky" | "text" }
        >;
      } =>
        (el.payload.kind === "sticky" || el.payload.kind === "text") &&
        el.payload.content.trim().length > 0,
    ),
  );
  const docNodes = sortByVisualReadingOrder(
    elements.filter(
      (
        el,
      ): el is CanvasElementItem & {
        payload: Extract<CanvasElementItem["payload"], { kind: "document" }>;
      } => el.payload.kind === "document",
    ),
  );

  const tasksHtml =
    sortedTasks.length > 0
      ? `<section class="section">
          <h2>${isId ? "Daftar Tugas" : "Task List"} (${sortedTasks.length})</h2>
          ${sortedTasks
            .map((card) => {
              const statusLabel = getTaskStatusLabel(card.status, locale);
              const subtasksHtml = card.subtasks
                .map(
                  (sub) =>
                    `<li class="${sub.done ? "done" : ""}">
                      <span class="chk">${sub.done ? "&#10003;" : ""}</span>
                      <span>${escapeHtml(sub.text)}${
                        sub.assigneeName
                          ? ` <em class="assignee">@${escapeHtml(sub.assigneeName)}</em>`
                          : ""
                      }</span>
                    </li>`,
                )
                .join("");
              return `<article class="task-card">
                <div class="task-head">
                  <strong>${escapeHtml(card.title)}</strong>
                  <span class="badge">${escapeHtml(statusLabel)}</span>
                </div>
                <div class="task-meta">
                  ${card.courseTag ? `<span>${escapeHtml(card.courseTag)}</span>` : ""}
                  ${card.deadline ? `<span>Deadline: ${escapeHtml(formatTaskDeadline(card.deadline, locale))}</span>` : ""}
                </div>
                ${subtasksHtml ? `<ul class="subtasks">${subtasksHtml}</ul>` : ""}
              </article>`;
            })
            .join("")}
        </section>`
      : "";

  const notesHtml =
    noteNodes.length > 0
      ? `<section class="section">
          <h2>${isId ? "Catatan &amp; Poin Kanvas" : "Canvas Notes &amp; Highlights"}</h2>
          <div class="notes-grid">
            ${noteNodes
              .map(
                (node) =>
                  `<div class="note-item">${escapeHtml(node.payload.content.trim()).replace(/\n/g, "<br/>")}</div>`,
              )
              .join("")}
          </div>
        </section>`
      : "";

  const docsHtml =
    docNodes.length > 0
      ? `<section class="section">
          <h2>${isId ? "Dokumen Referensi" : "Reference Documents"}</h2>
          <ul class="docs-list">
            ${docNodes
              .map((doc) => {
                const pageLabel = isId
                  ? `${doc.payload.pageCount} halaman`
                  : `${doc.payload.pageCount} ${doc.payload.pageCount === 1 ? "page" : "pages"}`;
                return `<li><strong>${escapeHtml(doc.payload.fileName)}</strong> — ${formatDocTypeLabel(doc.payload.docType, locale)} (${pageLabel})</li>`;
              })
              .join("")}
          </ul>
        </section>`
      : "";

  const html = `<!doctype html>
<html lang="${locale}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title.trim() || "SpaceKarsa")}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      color: #18181b;
      margin: 0;
      padding: 0;
      line-height: 1.5;
      font-size: 12px;
    }
    header {
      border-bottom: 1px solid #e4e4e7;
      padding-bottom: 10px;
      margin-bottom: 16px;
    }
    h1 { font-size: 20px; margin: 0 0 4px; }
    .meta { color: #71717a; font-size: 11px; }
    h2 {
      font-size: 13px;
      margin: 0 0 10px;
      color: #27272a;
      border-left: 3px solid #4f46e5;
      padding-left: 8px;
    }
    .section { margin-top: 18px; break-inside: avoid; }
    .snapshot {
      border: 1px solid #e4e4e7;
      border-radius: 10px;
      overflow: hidden;
      background: #fafafa;
      padding: 8px;
      text-align: center;
    }
    .snapshot img { max-width: 100%; max-height: 420px; object-fit: contain; display: block; margin: 0 auto; }
    .task-card {
      border: 1px solid #e4e4e7;
      border-radius: 8px;
      padding: 10px 12px;
      margin-bottom: 8px;
      break-inside: avoid;
    }
    .task-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .badge {
      font-size: 10px;
      font-weight: 600;
      background: #eef2ff;
      color: #4338ca;
      padding: 2px 7px;
      border-radius: 999px;
      white-space: nowrap;
    }
    .task-meta { color: #71717a; font-size: 11px; margin-top: 3px; display: flex; gap: 12px; }
    .subtasks { list-style: none; padding: 0; margin: 8px 0 0; }
    .subtasks li { display: flex; align-items: flex-start; gap: 6px; margin-bottom: 4px; }
    .subtasks li.done { color: #71717a; text-decoration: line-through; }
    .chk {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 13px;
      height: 13px;
      border: 1px solid #a1a1aa;
      border-radius: 3px;
      font-size: 9px;
      flex-shrink: 0;
      margin-top: 2px;
    }
    .assignee { color: #4f46e5; font-style: normal; font-weight: 500; }
    .notes-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
    .note-item {
      border: 1px solid #e4e4e7;
      border-radius: 8px;
      padding: 8px 10px;
      background: #fafafa;
      break-inside: avoid;
    }
    .docs-list { margin: 0; padding-left: 18px; }
    .docs-list li { margin-bottom: 4px; }
  </style>
</head>
<body>
  <header>
    <h1>${escapeHtml(title.trim() || (isId ? "Kanvas SpaceKarsa" : "SpaceKarsa Canvas"))}</h1>
    <div class="meta">
      SpaceKarsa · ${isId ? "Diekspor" : "Exported"} ${escapeHtml(formatExportTimestamp(locale))} WIB${
        members.length > 0
          ? ` · ${isId ? "Anggota" : "Members"}: ${escapeHtml(members.map((m) => m.name).join(", "))}`
          : ""
      }
    </div>
  </header>
  ${
    canvasDataUrl
      ? `<section class="section">
          <h2>${isId ? "Visual Kanvas" : "Canvas Snapshot"}</h2>
          <div class="snapshot"><img src="${canvasDataUrl}" alt="${isId ? "Visual Kanvas" : "Canvas Snapshot"}" /></div>
        </section>`
      : ""
  }
  ${tasksHtml}
  ${notesHtml}
  ${docsHtml}
</body>
</html>`;

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const cleanup = () => {
    window.setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1000);
  };

  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      cleanup();
    }
  };

  const doc = iframe.contentDocument;
  if (!doc) {
    cleanup();
    return false;
  }
  doc.open();
  doc.write(html);
  doc.close();
  return true;
}
