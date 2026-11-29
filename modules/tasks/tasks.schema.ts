import { z } from "zod";
import type { TaskSourceType, TaskStatus } from "@/generated/prisma/client";

export const TASK_STATUSES = ["todo", "in_progress", "done"] as const;
export const TASK_SOURCE_TYPES = ["manual", "voice", "ocr", "drop"] as const;

export const taskSubtaskSchema = z.object({
  id: z.string().min(1).max(64),
  text: z.string().trim().min(1, "Teks sub-task tidak boleh kosong").max(300),
  done: z.boolean(),
  assigneeName: z.string().trim().max(60).nullable().optional(),
});

export type TaskSubtask = z.infer<typeof taskSubtaskSchema>;

export const taskCardIdSchema = z.string().uuid("ID kartu tugas tidak valid");

const optionalCourseTag = z
  .string()
  .trim()
  .max(60, "Tag mata kuliah maksimal 60 karakter")
  .nullable()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : null));

const optionalDeadline = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((val) => {
    if (!val) return null;
    const parsed = new Date(val);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  });

export const createTaskCardSchema = z.object({
  id: z.string().uuid().optional(),
  title: z
    .string()
    .trim()
    .min(1, "Judul tugas wajib diisi")
    .max(160, "Judul tugas maksimal 160 karakter"),
  courseTag: optionalCourseTag,
  subtasks: z.array(taskSubtaskSchema).max(30).default([]),
  deadline: optionalDeadline,
  status: z.enum(TASK_STATUSES).default("todo"),
  sourceType: z.enum(TASK_SOURCE_TYPES).default("manual"),
  posX: z.number().finite().default(0),
  posY: z.number().finite().default(0),
});

export type CreateTaskCardInput = z.infer<typeof createTaskCardSchema>;

export const updateTaskCardSchema = z
  .object({
    title: z.string().trim().min(1).max(160).optional(),
    courseTag: optionalCourseTag,
    subtasks: z.array(taskSubtaskSchema).max(30).optional(),
    deadline: optionalDeadline,
    status: z.enum(TASK_STATUSES).optional(),
    posX: z.number().finite().optional(),
    posY: z.number().finite().optional(),
  })
  .refine(
    (data) =>
      data.title !== undefined ||
      data.courseTag !== undefined ||
      data.subtasks !== undefined ||
      data.deadline !== undefined ||
      data.status !== undefined ||
      data.posX !== undefined ||
      data.posY !== undefined,
    { message: "Minimal satu field perubahan harus diisi" },
  );

export type UpdateTaskCardInput = z.infer<typeof updateTaskCardSchema>;

export const generateTaskCardSchema = z
  .object({
    text: z
      .string()
      .trim()
      .max(12000, "Teks terlalu panjang (maksimal 12.000 karakter)")
      .optional(),
    documentId: z.string().uuid("ID dokumen tidak valid").optional(),
    sourceType: z.enum(TASK_SOURCE_TYPES).optional(),
    posX: z.number().finite().default(0),
    posY: z.number().finite().default(0),
  })
  .refine(
    (data) => Boolean(data.text && data.text.length > 0) || Boolean(data.documentId),
    {
      message: "Masukkan instruksi tugas atau pilih dokumen terlebih dahulu.",
      path: ["text"],
    },
  );

export type GenerateTaskCardInput = z.infer<typeof generateTaskCardSchema>;

export const aiExtractedTaskSchema = z.object({
  title: z.string().trim().min(1).max(160),
  courseTag: z.string().trim().max(60).nullable().optional(),
  deadlineIso: z.string().trim().nullable().optional(),
  subtasks: z.array(z.string().trim().min(1).max(300)).min(1).max(12),
});

export interface TaskCardItem {
  id: string;
  workspaceId: string;
  title: string;
  courseTag: string | null;
  subtasks: TaskSubtask[];
  deadline: string | null;
  status: TaskStatus;
  sourceType: TaskSourceType;
  posX: number;
  posY: number;
  createdAt: string;
  updatedAt: string;
}
