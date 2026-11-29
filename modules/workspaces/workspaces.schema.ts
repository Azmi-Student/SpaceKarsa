import { z } from "zod";
import type { WorkspaceRole } from "@/generated/prisma/client";
import {
  CANVAS_TEMPLATE_IDS,
  type CanvasTemplateId,
} from "@/modules/canvas/canvas.templates";

const workspaceTitleField = z
  .string()
  .trim()
  .min(1, "Judul kanvas tidak boleh kosong")
  .max(100, "Judul kanvas maksimal 100 karakter");

export const WORKSPACE_TEMPLATES = CANVAS_TEMPLATE_IDS;
export type WorkspaceTemplate = CanvasTemplateId;

export const createWorkspaceSchema = z.object({
  title: z
    .string()
    .trim()
    .max(100, "Judul kanvas maksimal 100 karakter")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : "Untitled Canvas")),
  template: z.enum(CANVAS_TEMPLATE_IDS).default("blank"),
});

export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;

export const joinWorkspaceSchema = z.object({
  linkOrToken: z
    .string()
    .trim()
    .min(8, "Masukkan Share Link atau kode token yang valid")
    .max(300, "Share Link terlalu panjang"),
});

export type JoinWorkspaceInput = z.infer<typeof joinWorkspaceSchema>;

export const renameWorkspaceSchema = z.object({
  title: workspaceTitleField,
});

export type RenameWorkspaceInput = z.infer<typeof renameWorkspaceSchema>;

export const workspaceIdSchema = z
  .string()
  .uuid("ID workspace tidak valid");

export const shareTokenSchema = z
  .string()
  .trim()
  .min(8, "Share token tidak valid")
  .max(64, "Share token tidak valid");

export interface WorkspaceMemberSummary {
  userId: string;
  name: string;
  avatarUrl: string | null;
  accessRole: WorkspaceRole;
}

export type WorkspacePreviewItem =
  | {
      kind: "box";
      variant: "sticky" | "text" | "document" | "task";
      x: number;
      y: number;
      w: number;
      h: number;
      fill: string;
      stroke: string;
    }
  | {
      kind: "line";
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      stroke: string;
    };

export interface WorkspaceSummary {
  id: string;
  title: string;
  shareToken: string;
  ownerId: string;
  ownerName: string;
  accessRole: WorkspaceRole;
  memberCount: number;
  taskCardCount: number;
  documentCount: number;
  elementCount: number;
  previewItems: WorkspacePreviewItem[];
  createdAt: string;
  updatedAt: string;
}
