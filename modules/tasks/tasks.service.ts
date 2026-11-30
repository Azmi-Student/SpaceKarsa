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
      description: "Short, clear title for the study task (max 100 characters).",
    },
    courseTag: {
      type: ["string", "null"],
      description:
        "Short course/subject name if mentioned (e.g. Database Systems, Calculus, Computer Networks), or null if unclear.",
    },
    deadlineIso: {
      type: ["string", "null"],
      description:
        "Deadline timestamp in ISO 8601 format with WIB +07:00 offset (e.g. 2026-11-27T23:59:00+07:00) if mentioned in the text, or null otherwise.",
    },
    subtasks: {
      type: "array",
      items: { type: "string" },
      description:
        "List of 2 to 7 concrete, actionable checklist steps that students can execute immediately.",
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

  const isId = locale === "id";

  const extracted = await generateStructuredJson({
    systemInstruction: isId
      ? [
          "Kamu adalah Karsa AI, asisten belajar mahasiswa di SpaceKarsa.",
          "Tugasmu adalah membaca instruksi tugas/soal kuliah dan mengubahnya menjadi 1 Actionable Task Card yang rapi, ringkas, dan dapat langsung dikerjakan.",
          "Gunakan Bahasa Indonesia yang natural dan jelas (atau Bahasa Inggris jika input ditulis dalam Bahasa Inggris).",
          "Jangan mengarang deadline jika tidak disebutkan; jika ada keterangan relatif seperti 'besok jam 23.59', hitung berdasarkan waktu WIB (+07:00) saat ini dan selalu kembalikan dengan offset +07:00.",
        ].join(" ")
      : [
          "You are Karsa AI, a university study assistant in SpaceKarsa.",
          "Your job is to read an assignment prompt or study notes and turn them into 1 clean, concise, immediately actionable Task Card.",
          "Write the title, courseTag, and subtasks in clear, concise English (or match Indonesian only if the input text is clearly written in Indonesian).",
          "Never invent a deadline if none is mentioned; if a relative deadline like 'tomorrow at 23:59' is mentioned, compute it from the current WIB (+07:00) time and return ISO 8601 with +07:00 offset.",
        ].join(" "),
    userPrompt: isId
      ? `Waktu saat ini (WIB / Asia/Jakarta): ${todayWibIso}\n${documentContextHeader}Instruksi / Soal:\n${trimmedSource}`
      : `Current time (WIB / Asia/Jakarta): ${todayWibIso}\n${documentContextHeader}Instructions / Notes:\n${trimmedSource}`,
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
