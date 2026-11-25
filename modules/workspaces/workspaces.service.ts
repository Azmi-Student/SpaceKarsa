import { randomBytes } from "node:crypto";
import { ForbiddenError, NotFoundError } from "@/lib/errors";
import { deleteStoredDirectory } from "@/lib/storage";
import {
  addWorkspaceCollaboratorIfAbsent,
  createWorkspaceWithCreator,
  deleteWorkspaceById,
  findWorkspaceByShareToken,
  findWorkspaceForMember,
  listWorkspacesForUser,
  updateWorkspaceTitle,
} from "./workspaces.repository";
import {
  shareTokenSchema,
  workspaceIdSchema,
  type CreateWorkspaceInput,
  type RenameWorkspaceInput,
  type WorkspaceSummary,
} from "./workspaces.schema";

type WorkspaceRow = Awaited<ReturnType<typeof listWorkspacesForUser>>[number];

function toWorkspaceSummary(row: WorkspaceRow): WorkspaceSummary {
  const membership = row.members[0];
  return {
    id: row.id,
    title: row.title,
    shareToken: row.shareToken,
    ownerId: row.ownerId,
    ownerName: row.owner.name,
    accessRole: membership?.accessRole ?? "collaborator",
    memberCount: row._count.members,
    taskCardCount: row._count.taskCards,
    documentCount: row._count.documents,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function generateShareToken(): string {
  return randomBytes(12).toString("base64url");
}

async function assertWorkspaceAccess(workspaceId: string, userId: string) {
  const parsedId = workspaceIdSchema.parse(workspaceId);
  const workspace = await findWorkspaceForMember(parsedId, userId);

  if (!workspace) {
    throw new NotFoundError("Kanvas tidak ditemukan.");
  }

  const membership = workspace.members[0];
  if (!membership) {
    throw new ForbiddenError("Kamu tidak memiliki akses ke kanvas ini.");
  }

  return { workspace, membership };
}

export async function listUserWorkspaces(
  userId: string,
): Promise<WorkspaceSummary[]> {
  const rows = await listWorkspacesForUser(userId);
  return rows.map(toWorkspaceSummary);
}

export async function getWorkspaceForUser(
  workspaceId: string,
  userId: string,
): Promise<WorkspaceSummary> {
  const { workspace } = await assertWorkspaceAccess(workspaceId, userId);
  return toWorkspaceSummary(workspace);
}

export async function createWorkspace(
  userId: string,
  input: CreateWorkspaceInput,
): Promise<WorkspaceSummary> {
  const created = await createWorkspaceWithCreator({
    ownerId: userId,
    title: input.title,
    shareToken: generateShareToken(),
  });
  return toWorkspaceSummary(created);
}

export async function renameWorkspace(
  workspaceId: string,
  userId: string,
  input: RenameWorkspaceInput,
): Promise<WorkspaceSummary> {
  const { workspace, membership } = await assertWorkspaceAccess(
    workspaceId,
    userId,
  );

  if (membership.accessRole !== "creator") {
    throw new ForbiddenError(
      "Hanya pembuat kanvas yang dapat mengubah nama papan.",
    );
  }

  const updated = await updateWorkspaceTitle(
    workspace.id,
    userId,
    input.title,
  );
  return toWorkspaceSummary(updated);
}

export async function deleteWorkspace(
  workspaceId: string,
  userId: string,
): Promise<{ id: string }> {
  const { workspace, membership } = await assertWorkspaceAccess(
    workspaceId,
    userId,
  );

  if (membership.accessRole !== "creator") {
    throw new ForbiddenError(
      "Hanya pembuat kanvas yang dapat menghapus papan.",
    );
  }

  const deleted = await deleteWorkspaceById(workspace.id);
  await deleteStoredDirectory(workspace.id).catch(() => undefined);
  return deleted;
}

export async function joinWorkspaceByShareToken(
  rawToken: string,
  userId: string,
): Promise<{ workspaceId: string; title: string }> {
  const token = shareTokenSchema.parse(rawToken);
  const workspace = await findWorkspaceByShareToken(token);

  if (!workspace) {
    throw new NotFoundError("Share Link tidak valid atau kanvas sudah dihapus.");
  }

  await addWorkspaceCollaboratorIfAbsent(workspace.id, userId);

  return {
    workspaceId: workspace.id,
    title: workspace.title,
  };
}
