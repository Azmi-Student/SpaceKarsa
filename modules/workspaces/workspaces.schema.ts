import { z } from "zod";
import type { WorkspaceRole } from "@/generated/prisma/client";

const workspaceTitleField = z
  .string()
  .trim()
  .min(1, "Judul kanvas tidak boleh kosong")
  .max(100, "Judul kanvas maksimal 100 karakter");

export const createWorkspaceSchema = z.object({
  title: z
    .string()
    .trim()
    .max(100, "Judul kanvas maksimal 100 karakter")
    .optional()
    .transform((val) => (val && val.length > 0 ? val : "Untitled Canvas")),
});

export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;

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
  createdAt: string;
  updatedAt: string;
}
