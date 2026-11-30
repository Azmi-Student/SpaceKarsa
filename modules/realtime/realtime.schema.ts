import { z } from "zod";
import {
  canvasElementPayloadSchema,
  type CanvasElementItem,
} from "@/modules/canvas/canvas.schema";
import {
  TASK_SOURCE_TYPES,
  TASK_STATUSES,
  taskSubtaskSchema,
  type TaskCardItem,
} from "@/modules/tasks/tasks.schema";

export const CURSOR_COLORS = [
  "#4f46e5", // indigo
  "#059669", // emerald
  "#d97706", // amber
  "#e11d48", // rose
  "#0284c7", // sky
  "#7c3aed", // violet
  "#0d9488", // teal
] as const;

export function pickCursorColor(userId: string): string {
  let hash = 0;
  for (let i = 0; i < userId.length; i += 1) {
    hash = (hash * 31 + userId.charCodeAt(i)) >>> 0;
  }
  return CURSOR_COLORS[hash % CURSOR_COLORS.length];
}

export const cursorMoveInputSchema = z.object({
  x: z.number().finite(),
  y: z.number().finite(),
});

export const canvasElementItemSchema = z.object({
  id: z.string().uuid(),
  workspaceId: z.string().uuid(),
  type: z.enum(["stroke", "text", "sticky", "connector", "document"]),
  posX: z.number().finite(),
  posY: z.number().finite(),
  payload: canvasElementPayloadSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const taskCardItemSchema = z.object({
  id: z.string().uuid(),
  workspaceId: z.string().uuid(),
  title: z.string().min(1).max(160),
  courseTag: z.string().max(60).nullable(),
  subtasks: z.array(taskSubtaskSchema).max(30),
  deadline: z.string().nullable(),
  status: z.enum(TASK_STATUSES),
  sourceType: z.enum(TASK_SOURCE_TYPES),
  posX: z.number().finite(),
  posY: z.number().finite(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const elementCreateEventSchema = z.object({
  element: canvasElementItemSchema,
});

export const elementUpdateEventSchema = z.object({
  elementId: z.string().uuid(),
  posX: z.number().finite().optional(),
  posY: z.number().finite().optional(),
  payload: canvasElementPayloadSchema.optional(),
});

export const elementDeleteEventSchema = z.object({
  elementId: z.string().uuid(),
});

export const taskCreateEventSchema = z.object({
  taskCard: taskCardItemSchema,
});

export const taskUpdateEventSchema = z.object({
  taskId: z.string().uuid(),
  patch: z.object({
    title: z.string().min(1).max(160).optional(),
    courseTag: z.string().max(60).nullable().optional(),
    subtasks: z.array(taskSubtaskSchema).max(30).optional(),
    deadline: z.string().nullable().optional(),
    status: z.enum(TASK_STATUSES).optional(),
    posX: z.number().finite().optional(),
    posY: z.number().finite().optional(),
  }),
});

export const taskDeleteEventSchema = z.object({
  taskId: z.string().uuid(),
});

export const workspaceTitleEventSchema = z.object({
  title: z.string().trim().min(1).max(120),
});

export const syncBatchEventSchema = z.object({
  elements: z.array(canvasElementItemSchema).max(40).default([]),
  taskCards: z.array(taskCardItemSchema).max(10).default([]),
});

export const strokeLiveEventSchema = z.object({
  strokeId: z.string().min(1).max(64),
  points: z.array(z.number().finite()).min(2).max(4000),
  color: z.string().min(1).max(32),
  strokeWidth: z.number().finite().min(1).max(32),
  opacity: z.number().finite().min(0.1).max(1).optional(),
});

export const strokeLiveEndEventSchema = z.object({
  strokeId: z.string().min(1).max(64),
});

export interface RemoteLiveStroke {
  socketId: string;
  strokeId: string;
  points: number[];
  color: string;
  strokeWidth: number;
  opacity?: number;
}

export interface PresenceUser {
  userId: string;
  name: string;
  avatarUrl: string | null;
  color: string;
}

export interface RemoteCursor {
  socketId: string;
  userId: string;
  name: string;
  avatarUrl: string | null;
  color: string;
  x: number;
  y: number;
  updatedAt: number;
}

export type ElementUpdateEvent = z.infer<typeof elementUpdateEventSchema>;
export type TaskUpdateEvent = z.infer<typeof taskUpdateEventSchema>;

export interface RealtimeBatchPayload {
  elements: CanvasElementItem[];
  taskCards: TaskCardItem[];
}
