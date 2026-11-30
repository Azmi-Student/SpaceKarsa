import type { Prisma } from "@/generated/prisma/client";
import { NotFoundError, ValidationError } from "@/lib/errors";
import {
  assertWorkspaceDocumentExists,
  deleteWorkspaceDocument,
} from "@/modules/documents/documents.service";
import {
  assertWorkspaceWriteAccess,
  getWorkspaceForUser,
} from "@/modules/workspaces/workspaces.service";
import {
  createCanvasElementRecord,
  deleteCanvasElementRecord,
  findCanvasElementInWorkspace,
  listCanvasElementsByWorkspace,
  updateCanvasElementRecord,
} from "./canvas.repository";
import {
  canvasElementIdSchema,
  canvasElementPayloadSchema,
  type CanvasElementItem,
  type CreateCanvasElementInput,
  type UpdateCanvasElementInput,
} from "./canvas.schema";

type CanvasElementRow = Awaited<
  ReturnType<typeof listCanvasElementsByWorkspace>
>[number];

function toCanvasElementItem(row: CanvasElementRow): CanvasElementItem | null {
  const parsed = canvasElementPayloadSchema.safeParse(row.payload);
  if (!parsed.success) {
    return null;
  }

  return {
    id: row.id,
    workspaceId: row.workspaceId,
    type: row.type,
    posX: row.posX,
    posY: row.posY,
    payload: parsed.data,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listWorkspaceCanvasElements(
  workspaceId: string,
  userId: string,
): Promise<CanvasElementItem[]> {
  const workspace = await getWorkspaceForUser(workspaceId, userId);
  const rows = await listCanvasElementsByWorkspace(workspace.id);

  return rows
    .map(toCanvasElementItem)
    .filter((item): item is CanvasElementItem => item !== null);
}

export async function createWorkspaceCanvasElement(
  workspaceId: string,
  userId: string,
  input: CreateCanvasElementInput,
): Promise<CanvasElementItem> {
  const workspace = await assertWorkspaceWriteAccess(workspaceId, userId);

  if (input.payload.kind === "document") {
    await assertWorkspaceDocumentExists(
      workspace.id,
      input.payload.documentId,
    );
  }

  const created = await createCanvasElementRecord({
    id: input.id,
    workspaceId: workspace.id,
    type: input.type,
    posX: input.posX,
    posY: input.posY,
    payload: input.payload as Prisma.InputJsonValue,
  });

  const item = toCanvasElementItem(created);
  if (!item) {
    throw new ValidationError("Payload elemen kanvas tidak valid.");
  }

  return item;
}

export async function updateWorkspaceCanvasElement(
  workspaceId: string,
  elementId: string,
  userId: string,
  input: UpdateCanvasElementInput,
): Promise<CanvasElementItem> {
  const workspace = await assertWorkspaceWriteAccess(workspaceId, userId);
  const parsedElementId = canvasElementIdSchema.parse(elementId);

  const existing = await findCanvasElementInWorkspace(
    workspace.id,
    parsedElementId,
  );
  if (!existing) {
    throw new NotFoundError("Elemen kanvas tidak ditemukan.");
  }

  if (input.payload && input.payload.kind !== existing.type) {
    throw new ValidationError("Tipe payload tidak sesuai dengan tipe elemen.");
  }

  const updated = await updateCanvasElementRecord(existing.id, {
    ...(input.posX !== undefined ? { posX: input.posX } : {}),
    ...(input.posY !== undefined ? { posY: input.posY } : {}),
    ...(input.payload !== undefined
      ? { payload: input.payload as Prisma.InputJsonValue }
      : {}),
  });

  const item = toCanvasElementItem(updated);
  if (!item) {
    throw new ValidationError("Payload elemen kanvas tidak valid.");
  }

  return item;
}

export async function deleteWorkspaceCanvasElement(
  workspaceId: string,
  elementId: string,
  userId: string,
): Promise<{ id: string }> {
  const workspace = await assertWorkspaceWriteAccess(workspaceId, userId);
  const parsedElementId = canvasElementIdSchema.parse(elementId);

  const existing = await findCanvasElementInWorkspace(
    workspace.id,
    parsedElementId,
  );
  if (!existing) {
    throw new NotFoundError("Elemen kanvas tidak ditemukan.");
  }

  const existingPayload = canvasElementPayloadSchema.safeParse(existing.payload);
  if (existingPayload.success && existingPayload.data.kind === "document") {
    await deleteWorkspaceDocument(
      workspace.id,
      existingPayload.data.documentId,
      userId,
    );
  }

  return deleteCanvasElementRecord(existing.id);
}
