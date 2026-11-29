import { z } from "zod";
import {
  STICKY_COLORS,
  type CanvasElementItem,
} from "@/modules/canvas/canvas.schema";
import type { TaskCardItem } from "@/modules/tasks/tasks.schema";

export const AGENT_LAYOUTS = ["radial", "columns", "flow", "stack"] as const;
export const AGENT_VIEW_MODES = ["canvas", "board"] as const;
export const AGENT_NOTE_ROLES = [
  "center",
  "branch",
  "step",
  "summary",
  "note",
] as const;

export const agentHistoryEntrySchema = z.object({
  role: z.enum(["user", "assistant"]),
  text: z.string().trim().min(1).max(1200),
});

export type AgentHistoryEntry = z.infer<typeof agentHistoryEntrySchema>;

export const runCanvasAgentInputSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(1, "Tuliskan perintah atau pertanyaan untuk Karsa AI.")
    .max(4000, "Perintah terlalu panjang (maksimal 4.000 karakter)."),
  activeView: z.enum(AGENT_VIEW_MODES).optional().default("canvas"),
  documentId: z.string().uuid("ID dokumen tidak valid").optional(),
  selectedIds: z.array(z.string().uuid()).max(30).optional().default([]),
  originX: z.number().finite().default(120),
  originY: z.number().finite().default(120),
  history: z.array(agentHistoryEntrySchema).max(8).optional().default([]),
});

export type RunCanvasAgentInput = z.infer<typeof runCanvasAgentInputSchema>;

const agentHeadingSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    subtitle: z.string().trim().max(200).nullable().optional(),
  })
  .nullable()
  .optional();

const agentNotePlanSchema = z.object({
  tempId: z.string().trim().min(1).max(40),
  content: z.string().trim().min(1).max(1200),
  color: z.enum(STICKY_COLORS).default("amber"),
  role: z.enum(AGENT_NOTE_ROLES).default("note"),
});

const agentConnectorPlanSchema = z.object({
  fromTempId: z.string().trim().min(1).max(40),
  toTempId: z.string().trim().min(1).max(40),
  label: z.string().trim().max(48).nullable().optional(),
  color: z.string().trim().max(24).nullable().optional(),
});

const agentTaskSubtaskPlanSchema = z.object({
  text: z.string().trim().min(1).max(260),
  assigneeName: z.string().trim().max(60).nullable().optional(),
});

const agentTaskCardPlanSchema = z.object({
  title: z.string().trim().min(1).max(160),
  courseTag: z.string().trim().max(60).nullable().optional(),
  deadlineIso: z.string().trim().nullable().optional(),
  status: z.enum(["todo", "in_progress", "done"]).optional().default("todo"),
  subtasks: z.array(agentTaskSubtaskPlanSchema).min(1).max(10),
});

export const aiAgentPlanSchema = z.object({
  reply: z.string().trim().min(1).max(1800),
  layout: z.enum(AGENT_LAYOUTS).default("flow"),
  heading: agentHeadingSchema,
  notes: z.array(agentNotePlanSchema).max(8).default([]),
  connectors: z.array(agentConnectorPlanSchema).max(10).default([]),
  taskCards: z.array(agentTaskCardPlanSchema).max(5).default([]),
});

export type AiAgentPlan = z.infer<typeof aiAgentPlanSchema>;

export interface AgentActionStats {
  headings: number;
  notes: number;
  connectors: number;
  taskCards: number;
}

export interface RunCanvasAgentResult {
  reply: string;
  createdElements: CanvasElementItem[];
  createdTaskCards: TaskCardItem[];
  stats: AgentActionStats;
}
