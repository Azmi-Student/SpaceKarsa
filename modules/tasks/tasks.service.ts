import { randomUUID } from "node:crypto";
import type { Prisma, TaskSourceType } from "@/generated/prisma/client";
import { generateStructuredJson } from "@/lib/ai/gemini";
import { NotFoundError } from "@/lib/errors";
import { getCurrentWibIsoString, parseIsoDate } from "@/lib/format";
import type { Locale } from "@/lib/i18n/types";
import { getWorkspaceDocumentText } from "@/modules/documents/documents.service";
import {
  assertWorkspaceWriteAccess,
  getWorkspaceForUser,
} from "@/modules/workspaces/workspaces.service";
import {
  createTaskCardRecord,
  deleteTaskCardRecord,
  findTaskCardInWorkspace,
  listTaskCardsByWorkspace,
  updateTaskCardRecord,
} from "./tasks.repository";
import {
  aiExtractedTaskSchema,
  taskCardIdSchema,
  taskSubtaskSchema,
  type CreateTaskCardInput,
  type GenerateTaskCardInput,
  type TaskCardItem,
  type TaskSubtask,
  type UpdateTaskCardInput,
} from "./tasks.schema";

type TaskCardRow = Awaited<ReturnType<typeof listTaskCardsByWorkspace>>[number];

const MAX_AI_INPUT_CHARS = 10000;

const GEMINI_TASK_RESPONSE_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    title: {
      type: "string",
      description:
        "Judul singkat dan jelas untuk tugas kuliah (maks 100 karakter).",
    },
    courseTag: {
      type: ["string", "null"],
      description:
        "Nama singkat mata kuliah jika disebutkan (misal: Basis Data, Kalkulus, Jaringan Komputer), atau null jika tidak jelas.",
    },
    deadlineIso: {
      type: ["string", "null"],
      description:
        "Tanggal tenggat waktu dalam format ISO 8601 dengan offset WIB +07:00 (contoh: 2026-11-27T23:59:00+07:00) jika disebutkan di teks, atau null jika tidak ada.",
    },
    subtasks: {
      type: "array",
      items: { type: "string" },
      description:
        "Daftar 2 hingga 7 langkah konkret (checklist sub-task) yang dapat langsung dikerjakan mahasiswa.",
    },
  },
  required: ["title", "subtasks"],
};

function parseSubtasks(raw: unknown): TaskSubtask[] {
  const parsed = taskSubtaskSchema.array().safeParse(raw);
  return parsed.success ? parsed.data : [];
}

function toTaskCardItem(row: TaskCardRow): TaskCardItem {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    title: row.title,
    courseTag: row.courseTag,
    subtasks: parseSubtasks(row.subtasks),
    deadline: row.deadline ? row.deadline.toISOString() : null,
    status: row.status,
    sourceType: row.sourceType,
    posX: row.posX,
    posY: row.posY,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listWorkspaceTaskCards(
  workspaceId: string,
  userId: string,
): Promise<TaskCardItem[]> {
  const workspace = await getWorkspaceForUser(workspaceId, userId);
  const rows = await listTaskCardsByWorkspace(workspace.id);
  return rows.map(toTaskCardItem);
}

export async function createWorkspaceTaskCard(
  workspaceId: string,
  userId: string,
  input: CreateTaskCardInput,
): Promise<TaskCardItem> {
  const workspace = await assertWorkspaceWriteAccess(workspaceId, userId);

  const created = await createTaskCardRecord({
    id: input.id,
    workspaceId: workspace.id,
    title: input.title,
    courseTag: input.courseTag ?? null,
    subtasks: input.subtasks as Prisma.InputJsonValue,
    deadline: input.deadline ?? null,
    status: input.status,
    sourceType: input.sourceType,
    posX: input.posX,
    posY: input.posY,
  });

  return toTaskCardItem(created);
}

export async function generateWorkspaceTaskCard(
  workspaceId: string,
  userId: string,
  input: GenerateTaskCardInput,
  locale: Locale = "en",
): Promise<TaskCardItem> {
  const workspace = await assertWorkspaceWriteAccess(workspaceId, userId);

  let sourceText = input.text?.trim() ?? "";
  let resolvedSourceType: TaskSourceType = input.sourceType ?? "manual";
  let documentContextHeader = "";

  if (input.documentId) {
    const doc = await getWorkspaceDocumentText(
      workspace.id,
      input.documentId,
      userId,
    );
    documentContextHeader = `Sumber Dokumen: ${doc.fileName}\n\n`;
    sourceText = sourceText ? `${sourceText}\n\n${doc.text}` : doc.text;
    resolvedSourceType = input.sourceType ?? "drop";
  }

  const trimmedSource = sourceText.slice(0, MAX_AI_INPUT_CHARS);
  const todayWibIso = getCurrentWibIsoString();

  const languageRule =
    locale === "id"
      ? "Gunakan bahasa yang sama dengan input pengguna (utamakan Bahasa Indonesia yang natural dan jelas)."
      : "Write the task card title, courseTag, and subtasks in clear, concise English by default (or match the input language if the input is clearly written in Indonesian).";

  const extracted = await generateStructuredJson({
    systemInstruction: [
      "Kamu adalah Karsa AI, asisten belajar mahasiswa di SpaceKarsa.",
      "Tugasmu adalah membaca instruksi tugas/soal kuliah dan mengubahnya menjadi 1 Actionable Task Card yang rapi, ringkas, dan dapat langsung dikerjakan.",
      languageRule,
      "Jangan mengarang deadline jika tidak disebutkan; jika ada keterangan relatif seperti 'besok jam 23.59' atau 'tomorrow 23:59', hitung berdasarkan waktu WIB (+07:00) saat ini dan selalu kembalikan dengan offset +07:00.",
    ].join(" "),
    userPrompt: `Waktu saat ini (WIB / Asia/Jakarta): ${todayWibIso}\n${documentContextHeader}Instruksi / Soal:\n${trimmedSource}`,
    responseJsonSchema: GEMINI_TASK_RESPONSE_SCHEMA,
    schema: aiExtractedTaskSchema,
  });

  const subtasks: TaskSubtask[] = extracted.subtasks.map((text) => ({
    id: randomUUID(),
    text,
    done: false,
  }));

  const created = await createTaskCardRecord({
    workspaceId: workspace.id,
    title: extracted.title,
    courseTag: extracted.courseTag?.trim() || null,
    subtasks: subtasks as Prisma.InputJsonValue,
    deadline: parseIsoDate(extracted.deadlineIso),
    status: "todo",
    sourceType: resolvedSourceType,
    posX: input.posX,
    posY: input.posY,
  });

  return toTaskCardItem(created);
}

export async function updateWorkspaceTaskCard(
  workspaceId: string,
  taskId: string,
  userId: string,
  input: UpdateTaskCardInput,
): Promise<TaskCardItem> {
  const workspace = await assertWorkspaceWriteAccess(workspaceId, userId);
  const parsedTaskId = taskCardIdSchema.parse(taskId);

  const existing = await findTaskCardInWorkspace(workspace.id, parsedTaskId);
  if (!existing) {
    throw new NotFoundError("Kartu tugas tidak ditemukan.");
  }

  const updated = await updateTaskCardRecord(existing.id, {
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.courseTag !== undefined ? { courseTag: input.courseTag } : {}),
    ...(input.subtasks !== undefined
      ? { subtasks: input.subtasks as Prisma.InputJsonValue }
      : {}),
    ...(input.deadline !== undefined ? { deadline: input.deadline } : {}),
    ...(input.status !== undefined ? { status: input.status } : {}),
    ...(input.posX !== undefined ? { posX: input.posX } : {}),
    ...(input.posY !== undefined ? { posY: input.posY } : {}),
  });

  return toTaskCardItem(updated);
}

export async function deleteWorkspaceTaskCard(
  workspaceId: string,
  taskId: string,
  userId: string,
): Promise<{ id: string }> {
  const workspace = await assertWorkspaceWriteAccess(workspaceId, userId);
  const parsedTaskId = taskCardIdSchema.parse(taskId);

  const existing = await findTaskCardInWorkspace(workspace.id, parsedTaskId);
  if (!existing) {
    throw new NotFoundError("Kartu tugas tidak ditemukan.");
  }

  return deleteTaskCardRecord(existing.id);
}
