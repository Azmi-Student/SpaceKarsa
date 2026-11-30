import { randomUUID } from "node:crypto";
import { generateStructuredJson } from "@/lib/ai/gemini";
import { getCurrentWibIsoString, parseIsoDate } from "@/lib/format";
import type { Locale } from "@/lib/i18n/types";
import {
  DEFAULT_STICKY_HEIGHT,
  INK_COLORS,
} from "@/modules/canvas/canvas.constants";
import { computeContentBounds } from "@/modules/canvas/canvas.geometry";
import type {
  CanvasElementItem,
  CreateCanvasElementInput,
} from "@/modules/canvas/canvas.schema";
import {
  createWorkspaceCanvasElement,
  listWorkspaceCanvasElements,
} from "@/modules/canvas/canvas.service";
import { getWorkspaceDocumentText } from "@/modules/documents/documents.service";
import type { TaskCardItem, TaskSubtask } from "@/modules/tasks/tasks.schema";
import {
  createWorkspaceTaskCard,
  listWorkspaceTaskCards,
} from "@/modules/tasks/tasks.service";
import {
  assertWorkspaceWriteAccess,
  listWorkspaceMembersForUser,
} from "@/modules/workspaces/workspaces.service";
import {
  aiAgentPlanSchema,
  type AiAgentPlan,
  type RunCanvasAgentInput,
  type RunCanvasAgentResult,
} from "./ai.schema";

const MAX_BOARD_CONTEXT_CHARS = 3600;
const MAX_DOC_CONTEXT_CHARS = 8000;

const ALLOWED_CONNECTOR_HEXES: Set<string> = new Set(
  INK_COLORS.map((c) => c.hex.toLowerCase()),
);

const DOC_REFERENCE_PATTERN =
  /\b(dokumen|document|doc|pdf|modul|module|materi|material|lecture|slide|file|soal|assignment|bab|chapter|halaman|page|referensi|reference|ringkas|rangkum|summarize|summary)\b/i;

function buildGeminiAgentResponseSchema(
  locale: Locale,
): Record<string, unknown> {
  const isId = locale === "id";
  return {
    type: "object",
    properties: {
      reply: {
        type: "string",
        description: isId
          ? "Jawaban singkat, jelas, dan natural dalam Bahasa Indonesia (atau Bahasa Inggris jika perintah pengguna ditulis dalam Bahasa Inggris) yang menjelaskan aksi yang dieksekusi di kanvas atau menjawab pertanyaan pengguna berdasarkan konteks workspace."
          : "A short, clear, natural reply in English (or Indonesian only if the user's prompt is clearly written in Indonesian) explaining the actions executed on the canvas/board or answering the user's question from workspace context.",
      },
      layout: {
        type: "string",
        enum: ["radial", "columns", "flow", "stack"],
        description:
          "Layout pattern for sticky notes: 'radial' for a central-topic mindmap, 'flow' for sequential steps, 'columns' for categories/comparisons, 'stack' for 1-2 concise summaries.",
      },
      heading: {
        type: ["object", "null"],
        properties: {
          title: { type: "string" },
          subtitle: { type: ["string", "null"] },
        },
        required: ["title"],
        description:
          "Optional section title placed above the sticky note cluster when creating a mindmap, topic board, or summary.",
      },
      notes: {
        type: "array",
        items: {
          type: "object",
          properties: {
            tempId: {
              type: "string",
              description: "Short temporary ID (e.g. n1, n2, n3) for connector references.",
            },
            content: {
              type: "string",
              description:
                "Concise, structured sticky note text (short bullets allowed), max 6-8 lines for readability.",
            },
            color: {
              type: "string",
              enum: ["amber", "emerald", "sky", "rose", "indigo"],
            },
            role: {
              type: "string",
              enum: ["center", "branch", "step", "summary", "note"],
            },
          },
          required: ["tempId", "content", "color", "role"],
        },
        description:
          "New sticky notes to create directly on the canvas (empty array if only creating Task Cards or answering a question).",
      },
      connectors: {
        type: "array",
        items: {
          type: "object",
          properties: {
            fromTempId: { type: "string" },
            toTempId: { type: "string" },
            label: {
              type: ["string", "null"],
              description: isId
                ? "Label relasi sangat singkat 1-3 kata (misal: terdiri dari, lanjut ke, syarat)."
                : "Very short 1-3 word relation label (e.g. leads to, includes, requires).",
            },
            color: {
              type: ["string", "null"],
              description: "Arrow hex color: #4f46e5, #059669, #d97706, #dc2626, or #18181b.",
            },
          },
          required: ["fromTempId", "toTempId"],
        },
        description:
          "Auto-snapped connector arrows between sticky notes referencing tempId values from notes.",
      },
      taskCards: {
        type: "array",
        items: {
          type: "object",
          properties: {
            title: { type: "string" },
            courseTag: { type: ["string", "null"] },
            deadlineIso: {
              type: ["string", "null"],
              description:
                "ISO 8601 deadline with WIB +07:00 offset (e.g. 2026-11-30T23:59:00+07:00), or null if not mentioned.",
            },
            status: {
              type: "string",
              enum: ["todo", "in_progress", "done"],
              description:
                "Kanban column: 'todo' for not started, 'in_progress' for active work, 'done' for completed.",
            },
            subtasks: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  text: { type: "string" },
                  assigneeName: {
                    type: ["string", "null"],
                    description:
                      "Exact workspace member name from the members list when delegation is requested, otherwise null.",
                  },
                },
                required: ["text"],
              },
            },
          },
          required: ["title", "subtasks"],
        },
        description:
          "New Actionable Task Cards to create on the Kanban Board & Canvas (0-5 cards).",
      },
    },
    required: ["reply", "layout", "notes", "connectors", "taskCards"],
  };
}

function estimateStickyHeight(content: string, width: number): number {
  const charsPerLine = Math.max(20, Math.floor((width - 28) / 7.4));
  const rawLines = content.split("\n");
  let visualLines = 0;

  for (const line of rawLines) {
    visualLines += Math.max(1, Math.ceil(line.length / charsPerLine));
  }

  return Math.min(284, Math.max(DEFAULT_STICKY_HEIGHT, 64 + visualLines * 22));
}

function sanitizeConnectorColor(color: string | null | undefined): string {
  if (!color) return "#4f46e5";
  const normalized = color.trim().toLowerCase();
  return ALLOWED_CONNECTOR_HEXES.has(normalized) ? normalized : "#4f46e5";
}

function matchMemberName(
  candidate: string | null | undefined,
  memberNames: string[],
): string | null {
  const trimmed = candidate?.trim();
  if (!trimmed || memberNames.length === 0) return null;

  const lower = trimmed.toLowerCase();
  const exact = memberNames.find((name) => name.toLowerCase() === lower);
  if (exact) return exact;

  const partial = memberNames.find(
    (name) =>
      name.toLowerCase().includes(lower) || lower.includes(name.toLowerCase()),
  );
  return partial ?? null;
}

function buildWorkspaceSnapshot(options: {
  workspaceTitle: string;
  memberNames: string[];
  elements: CanvasElementItem[];
  taskCards: TaskCardItem[];
  selectedIds: string[];
}): string {
  const selectedSet = new Set(options.selectedIds);
  const lines: string[] = [
    `Judul Kanvas: ${options.workspaceTitle}`,
    `Anggota Tim (${options.memberNames.length}): ${options.memberNames.join(", ") || "-"}`,
  ];

  const docElements = options.elements.filter(
    (el): el is CanvasElementItem & { payload: { kind: "document"; documentId: string; fileName: string; docType: "task" | "material"; pageCount: number; chunkCount: number } } =>
      el.payload.kind === "document",
  );
  if (docElements.length > 0) {
    lines.push(
      `Dokumen di Kanvas: ${docElements
        .map(
          (d) =>
            `${d.payload.fileName} (${d.payload.docType === "task" ? "Soal Tugas" : "Materi"}, ${d.payload.pageCount} hal)`,
        )
        .join("; ")}`,
    );
  }

  const noteSnippets: string[] = [];
  for (const el of options.elements) {
    if (el.payload.kind === "sticky" || el.payload.kind === "text") {
      const content = el.payload.content.trim();
      if (!content) continue;
      const prefix = selectedSet.has(el.id) ? "[DIPILIH] " : "";
      const tag = el.payload.kind === "sticky" ? "Sticky" : "Teks";
      noteSnippets.push(`- ${prefix}${tag}: ${content.slice(0, 260)}`);
    }
  }

  if (noteSnippets.length > 0) {
    lines.push("Catatan di Kanvas:");
    lines.push(noteSnippets.slice(0, 24).join("\n"));
  } else {
    lines.push("Catatan di Kanvas: (masih kosong)");
  }

  if (options.taskCards.length > 0) {
    lines.push("Task Card yang Sudah Ada:");
    for (const card of options.taskCards.slice(0, 10)) {
      const doneCount = card.subtasks.filter((s) => s.done).length;
      const prefix = selectedSet.has(card.id) ? "[DIPILIH] " : "";
      lines.push(
        `- ${prefix}${card.title}${card.courseTag ? ` [${card.courseTag}]` : ""} (${doneCount}/${card.subtasks.length} selesai)`,
      );
    }
  }

  return lines.join("\n").slice(0, MAX_BOARD_CONTEXT_CHARS);
}

function resolveAnchorOrigin(
  requestedX: number,
  requestedY: number,
  existingElements: CanvasElementItem[],
  existingTaskCards: TaskCardItem[],
): { baseX: number; baseY: number } {
  const existingBounds = computeContentBounds(
    existingElements,
    existingTaskCards.map((card) => ({
      id: card.id,
      posX: card.posX,
      posY: card.posY,
      subtasksCount: card.subtasks.length,
    })),
  );

  if (!existingBounds) {
    return {
      baseX: Math.round(requestedX - 360),
      baseY: Math.round(requestedY - 210),
    };
  }

  // If the requested viewport center overlaps existing content, place the new
  // Agent cluster cleanly to the right of existing content to prevent collisions.
  const overlaps =
    requestedX >= existingBounds.minX - 180 &&
    requestedX <= existingBounds.maxX + 180 &&
    requestedY >= existingBounds.minY - 120 &&
    requestedY <= existingBounds.maxY + 120;

  if (overlaps) {
    return {
      baseX: Math.round(existingBounds.maxX + 96),
      baseY: Math.round(existingBounds.minY),
    };
  }

  return {
    baseX: Math.round(requestedX - 240),
    baseY: Math.round(requestedY - 160),
  };
}

function buildSpatialElementsFromPlan(
  plan: AiAgentPlan,
  baseX: number,
  baseY: number,
): {
  elementsToCreate: CreateCanvasElementInput[];
  taskStartX: number;
  taskStartY: number;
  headingCount: number;
  noteCount: number;
  connectorCount: number;
} {
  const elementsToCreate: CreateCanvasElementInput[] = [];
  const tempToRealId = new Map<string, string>();
  const positionedNotes: Array<{
    tempId: string;
    realId: string;
    role: AiAgentPlan["notes"][number]["role"];
    x: number;
    y: number;
    width: number;
    height: number;
  }> = [];

  const hasHeading = Boolean(plan.heading?.title);
  const contentTopY = hasHeading
    ? baseY + (plan.heading?.subtitle ? 84 : 56)
    : baseY;

  let headingCount = 0;
  if (plan.heading?.title) {
    elementsToCreate.push({
      id: randomUUID(),
      type: "text",
      posX: baseX,
      posY: baseY,
      payload: {
        kind: "text",
        content: plan.heading.title,
        fontSize: 26,
        color: "#18181b",
      },
    });
    headingCount += 1;

    if (plan.heading.subtitle?.trim()) {
      elementsToCreate.push({
        id: randomUUID(),
        type: "text",
        posX: baseX,
        posY: baseY + 40,
        payload: {
          kind: "text",
          content: plan.heading.subtitle.trim(),
          fontSize: 14,
          color: "#4f46e5",
        },
      });
      headingCount += 1;
    }
  }

  const notes = plan.notes;
  if (notes.length > 0) {
    const isRadial =
      plan.layout === "radial" &&
      notes.length >= 3 &&
      (notes.some((n) => n.role === "center") || notes.length >= 4);

    if (isRadial) {
      const centerIdx = Math.max(
        0,
        notes.findIndex((n) => n.role === "center"),
      );
      const centerNote = notes[centerIdx];
      const branches = notes.filter((_, idx) => idx !== centerIdx);

      const centerW = 248;
      const centerH = estimateStickyHeight(centerNote.content, centerW);
      const centerX = baseX + 324;
      const centerY = contentTopY + 188;

      const centerId = randomUUID();
      tempToRealId.set(centerNote.tempId, centerId);
      positionedNotes.push({
        tempId: centerNote.tempId,
        realId: centerId,
        role: "center",
        x: centerX,
        y: centerY,
        width: centerW,
        height: centerH,
      });

      const radialSlots: Array<{ dx: number; dy: number }> = [
        { dx: 0, dy: 0 },
        { dx: 648, dy: 0 },
        { dx: 0, dy: 344 },
        { dx: 648, dy: 344 },
        { dx: 324, dy: -220 },
        { dx: 324, dy: 432 },
        { dx: -300, dy: 188 },
      ];

      branches.forEach((branch, index) => {
        const slot = radialSlots[index] ?? {
          dx: (index % 3) * 308,
          dy: 580 + Math.floor(index / 3) * 260,
        };
        const width = 236;
        const height = estimateStickyHeight(branch.content, width);
        const realId = randomUUID();
        tempToRealId.set(branch.tempId, realId);
        positionedNotes.push({
          tempId: branch.tempId,
          realId,
          role: branch.role,
          x: baseX + slot.dx,
          y: contentTopY + Math.max(0, slot.dy),
          width,
          height,
        });
      });
    } else {
      const cols =
        plan.layout === "stack"
          ? 1
          : notes.length <= 2
            ? notes.length
            : notes.length === 4 && plan.layout === "columns"
              ? 2
              : 3;
      const cardW = plan.layout === "stack" ? 310 : 246;
      const gapX = plan.layout === "flow" ? 96 : 48;
      const gapY = 72;

      const rowHeights: number[] = [];
      notes.forEach((note, idx) => {
        const row = Math.floor(idx / cols);
        const h = estimateStickyHeight(note.content, cardW);
        rowHeights[row] = Math.max(rowHeights[row] ?? DEFAULT_STICKY_HEIGHT, h);
      });

      notes.forEach((note, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        let yOffset = 0;
        for (let r = 0; r < row; r += 1) {
          yOffset += (rowHeights[r] ?? DEFAULT_STICKY_HEIGHT) + gapY;
        }
        const width = cardW;
        const height = estimateStickyHeight(note.content, width);
        const realId = randomUUID();
        tempToRealId.set(note.tempId, realId);
        positionedNotes.push({
          tempId: note.tempId,
          realId,
          role: note.role,
          x: baseX + col * (cardW + gapX),
          y: contentTopY + yOffset,
          width,
          height,
        });
      });
    }

    for (const placed of positionedNotes) {
      const source = notes.find((n) => n.tempId === placed.tempId);
      if (!source) continue;
      elementsToCreate.push({
        id: placed.realId,
        type: "sticky",
        posX: placed.x,
        posY: placed.y,
        payload: {
          kind: "sticky",
          content: source.content,
          color: source.color,
          width: placed.width,
          height: placed.height,
        },
      });
    }
  }

  // Create semantic auto-snapped connectors linked by real UUIDs
  const seenEdges = new Set<string>();
  let connectorCount = 0;

  const pushConnector = (
    fromId: string,
    toId: string,
    label?: string | null,
    color?: string | null,
  ) => {
    if (fromId === toId) return;
    const edgeKey = `${fromId}->${toId}`;
    if (seenEdges.has(edgeKey)) return;
    seenEdges.add(edgeKey);

    const fromNode = positionedNotes.find((n) => n.realId === fromId);
    const toNode = positionedNotes.find((n) => n.realId === toId);
    if (!fromNode || !toNode) return;

    elementsToCreate.push({
      id: randomUUID(),
      type: "connector",
      posX: fromNode.x + fromNode.width / 2,
      posY: fromNode.y + fromNode.height / 2,
      payload: {
        kind: "connector",
        fromElementId: fromId,
        toElementId: toId,
        x1: fromNode.x + fromNode.width / 2,
        y1: fromNode.y + fromNode.height / 2,
        x2: toNode.x + toNode.width / 2,
        y2: toNode.y + toNode.height / 2,
        color: sanitizeConnectorColor(color),
        ...(label?.trim() ? { label: label.trim() } : {}),
      },
    });
    connectorCount += 1;
  };

  for (const conn of plan.connectors) {
    const fromId = tempToRealId.get(conn.fromTempId);
    const toId = tempToRealId.get(conn.toTempId);
    if (fromId && toId) {
      pushConnector(fromId, toId, conn.label, conn.color);
    }
  }

  // Safety net: if LLM chose radial mindmap with center + branches but omitted connectors, connect them automatically
  if (plan.layout === "radial" && connectorCount === 0 && positionedNotes.length >= 2) {
    const center =
      positionedNotes.find((n) => n.role === "center") ?? positionedNotes[0];
    for (const node of positionedNotes) {
      if (node.realId !== center.realId) {
        pushConnector(center.realId, node.realId, undefined, "#4f46e5");
      }
    }
  }

  let notesMaxX = baseX;
  for (const placed of positionedNotes) {
    if (placed.x + placed.width > notesMaxX) {
      notesMaxX = placed.x + placed.width;
    }
  }

  const taskStartX =
    positionedNotes.length > 0 ? Math.round(notesMaxX + 76) : baseX;
  const taskStartY = contentTopY;

  return {
    elementsToCreate,
    taskStartX,
    taskStartY,
    headingCount,
    noteCount: positionedNotes.length,
    connectorCount,
  };
}

export async function runWorkspaceCanvasAgent(
  workspaceId: string,
  userId: string,
  input: RunCanvasAgentInput,
  locale: Locale = "en",
): Promise<RunCanvasAgentResult> {
  const workspace = await assertWorkspaceWriteAccess(workspaceId, userId);

  const [members, existingElements, existingTaskCards] = await Promise.all([
    listWorkspaceMembersForUser(workspace.id, userId),
    listWorkspaceCanvasElements(workspace.id, userId),
    listWorkspaceTaskCards(workspace.id, userId),
  ]);

  const memberNames = members.map((m) => m.name);

  // Resolve primary document text (explicitly selected OR auto-inferred when prompt references docs)
  let documentContextBlock = "";
  let resolvedDocumentId = input.documentId;

  if (!resolvedDocumentId && DOC_REFERENCE_PATTERN.test(input.prompt)) {
    const firstDoc = existingElements.find(
      (el) => el.payload.kind === "document" && el.payload.chunkCount > 0,
    );
    if (firstDoc && firstDoc.payload.kind === "document") {
      resolvedDocumentId = firstDoc.payload.documentId;
    }
  }

  if (resolvedDocumentId) {
    try {
      const doc = await getWorkspaceDocumentText(
        workspace.id,
        resolvedDocumentId,
        userId,
      );
      documentContextBlock = `\n\nIsi Dokumen Referensi (${doc.fileName}):\n${doc.text.slice(0, MAX_DOC_CONTEXT_CHARS)}`;
    } catch {
      // Document may have been deleted or empty; proceed with board context
    }
  }

  const boardSnapshot = buildWorkspaceSnapshot({
    workspaceTitle: workspace.title,
    memberNames,
    elements: existingElements,
    taskCards: existingTaskCards,
    selectedIds: input.selectedIds,
  });

  const historyBlock =
    input.history.length > 0
      ? `\n\nRiwayat Percakapan Singkat:\n${input.history
          .slice(-6)
          .map((h) => `${h.role === "user" ? "Mahasiswa" : "Karsa AI"}: ${h.text}`)
          .join("\n")}`
      : "";

  const todayWibIso = getCurrentWibIsoString();

  const isId = locale === "id";
  const activeViewLabel =
    input.activeView === "board"
      ? isId
        ? "Board (Papan Tugas Kanban 3 Kolom: To Do, Proses, Selesai)"
        : "Board (3-Column Kanban Board: To Do, In Progress, Done)"
      : isId
        ? "Kanvas (Infinite Visual Study Canvas)"
        : "Canvas (Infinite Visual Study Canvas)";

  const systemInstruction = isId
    ? [
        "Kamu adalah Karsa AI Agent, asisten belajar spasial & manajemen tugas di aplikasi SpaceKarsa untuk mahasiswa.",
        "Ruang kerja SpaceKarsa punya 2 tampilan yang saling sinkron: (A) Kanvas (Sticky Note, Teks, Panah berlabel, dan Task Card) dan (B) Board Kanban 3 kolom (To Do, Proses, Selesai) yang menampilkan seluruh Task Card.",
        "Panduan memilih aksi secara cerdas:",
        "1) SANGAT PENTING — Jika Tampilan Aktif Pengguna adalah 'Board' ATAU pengguna meminta 'buatin board / papan tugas / kanban / task card / to-do list': WAJIB prioritaskan mengisi array taskCards (buat 2-4 Actionable Task Card yang langsung muncul di kolom To Do / Proses / Selesai berdasarkan judul kanvas, catatan kanvas, atau topik yang diminta) dan biarkan notes=[] serta connectors=[] kecuali pengguna secara eksplisit meminta membuat mindmap atau sticky note di kanvas!",
        "2) Jika Tampilan Aktif Pengguna adalah 'Kanvas' dan pengguna meminta mindmap, peta konsep, bagan alur, atau rangkuman/ringkasan visual -> isi heading (opsional), 1-6 notes yang ringkas & informatif, dan connectors (jika relevan) antar tempId dengan label 1-3 kata yang bermakna. Gunakan layout 'radial' untuk mindmap (1 note role='center', sisanya role='branch'), 'flow' untuk langkah berurutan, 'columns' untuk kategori/perbandingan, 'stack' untuk 1-2 ringkasan. WAJIB biarkan taskCards=[] kecuali pengguna secara eksplisit meminta dibuatkan task card, checklist tugas, atau papan tugas/board!",
        "3) Jika pengguna meminta keduanya sekaligus (misal: mindmap materi sekaligus task card), eksekusi keduanya sekaligus!",
        "4) Jika pengguna hanya bertanya konsep atau isi dokumen tanpa meminta membuat objek -> biarkan notes=[], connectors=[], taskCards=[] dan jawab langsung dengan ringkas, akurat, serta berlandaskan konteks dokumen/catatan workspace pada field reply.",
        "5) Jangan mengarang deadline jika tidak disebutkan; jika ada keterangan relatif seperti 'besok jam 23.59', hitung berdasarkan waktu WIB (+07:00) saat ini dan kembalikan format ISO 8601 dengan offset +07:00.",
        "6) Jika pengguna meminta pembagian peran dan ada anggota di daftar workspace, isi assigneeName persis sesuai nama anggota workspace; jika tidak diminta atau anggota hanya 1, isi null.",
        "7) Utamakan Bahasa Indonesia yang natural, padat, bebas basa-basi (kecuali jika pengguna menulis perintah dalam Bahasa Inggris, ikuti bahasa pengguna), dan pastikan konten setiap kartu mudah dipindai.",
      ].join(" ")
    : [
        "You are Karsa AI Agent, a spatial study and task-management assistant inside SpaceKarsa for university students.",
        "Every SpaceKarsa workspace has 2 synced views: (A) Canvas (Sticky Notes, Text, Labeled Connectors, and Task Cards) and (B) 3-Column Kanban Board (To Do, In Progress, Done) displaying all Task Cards.",
        "Smart action guidelines:",
        "1) CRITICAL — If the user's Active View is 'Board' OR the user asks to create/build a board, Kanban, task cards, or to-do list: prioritize populating taskCards (create 2-4 Actionable Task Cards across To Do / In Progress / Done based on the workspace title, canvas notes, or requested topic) and keep notes=[] and connectors=[] unless the user explicitly asks for sticky notes or a mindmap too!",
        "2) If the user's Active View is 'Canvas' and they ask for a mindmap, concept map, flowchart, or visual summary -> populate heading (optional), 1-6 concise notes, and relevant connectors between tempIds with meaningful 1-3 word labels. Use 'radial' for mindmaps (1 center note + branch notes), 'flow' for sequential steps, 'columns' for comparisons/categories, and 'stack' for 1-2 summaries. Keep taskCards=[] unless the user explicitly requests task cards, checklists, or a board!",
        "3) If the user asks for both (e.g., a study mindmap plus a task card), generate both together!",
        "4) If the user is only asking a question about a concept or uploaded document without requesting canvas objects -> keep notes=[], connectors=[], taskCards=[] and answer concisely and accurately in reply grounded in workspace context.",
        "5) Never invent a deadline if none is mentioned; if a relative time like 'tomorrow at 23:59' is mentioned, compute it from the current WIB (+07:00) timestamp and return ISO 8601 with +07:00 offset.",
        "6) If role delegation is requested and multiple workspace members exist, set assigneeName to exact names from the workspace member list; otherwise set null.",
        "7) ALWAYS write reply, headings, sticky notes, arrow labels, and task cards in clear, natural, concise English (switch to Indonesian ONLY if the user's prompt is clearly written in Indonesian).",
      ].join(" ");

  const userPrompt = isId
    ? `Waktu saat ini (WIB / Asia/Jakarta): ${todayWibIso}\nTampilan Aktif Pengguna: ${activeViewLabel}\n\nKonteks Ruang Kerja Saat Ini:\n${boardSnapshot}${documentContextBlock}${historyBlock}\n\nPerintah Mahasiswa:\n${input.prompt}`
    : `Current time (WIB / Asia/Jakarta): ${todayWibIso}\nActive User View: ${activeViewLabel}\n\nCurrent Workspace Context:\n${boardSnapshot}${documentContextBlock}${historyBlock}\n\nStudent Prompt:\n${input.prompt}`;

  const plan = await generateStructuredJson({
    systemInstruction,
    userPrompt,
    responseJsonSchema: buildGeminiAgentResponseSchema(locale),
    schema: aiAgentPlanSchema,
  });

  const { baseX, baseY } = resolveAnchorOrigin(
    input.originX,
    input.originY,
    existingElements,
    existingTaskCards,
  );

  const layoutResult = buildSpatialElementsFromPlan(plan, baseX, baseY);

  const createdElements: CanvasElementItem[] = [];
  for (const elInput of layoutResult.elementsToCreate) {
    const saved = await createWorkspaceCanvasElement(
      workspace.id,
      userId,
      elInput,
    );
    createdElements.push(saved);
  }

  const createdTaskCards: TaskCardItem[] = [];
  for (let i = 0; i < plan.taskCards.length; i += 1) {
    const taskPlan = plan.taskCards[i];
    const subtasks: TaskSubtask[] = taskPlan.subtasks.map((item) => {
      const matchedAssignee = matchMemberName(item.assigneeName, memberNames);
      return {
        id: randomUUID(),
        text: item.text,
        done: false,
        ...(matchedAssignee ? { assigneeName: matchedAssignee } : {}),
      };
    });

    const savedCard = await createWorkspaceTaskCard(workspace.id, userId, {
      title: taskPlan.title,
      courseTag: taskPlan.courseTag?.trim() || null,
      subtasks,
      deadline: parseIsoDate(taskPlan.deadlineIso),
      status: taskPlan.status ?? "todo",
      sourceType: resolvedDocumentId ? "drop" : "manual",
      posX: layoutResult.taskStartX + (i % 3) * 344,
      posY: layoutResult.taskStartY + Math.floor(i / 3) * 320,
    });
    createdTaskCards.push(savedCard);
  }

  return {
    reply: plan.reply,
    createdElements,
    createdTaskCards,
    stats: {
      headings: layoutResult.headingCount,
      notes: layoutResult.noteCount,
      connectors: layoutResult.connectorCount,
      taskCards: createdTaskCards.length,
    },
  };
}
