import type { CanvasElementType, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

const canvasElementSelect = {
  id: true,
  workspaceId: true,
  type: true,
  posX: true,
  posY: true,
  payload: true,
  createdAt: true,
  updatedAt: true,
} as const;

export async function listCanvasElementsByWorkspace(workspaceId: string) {
  return prisma.canvasElement.findMany({
    where: { workspaceId },
    select: canvasElementSelect,
    orderBy: { createdAt: "asc" },
  });
}

export async function findCanvasElementInWorkspace(
  workspaceId: string,
  elementId: string,
) {
  return prisma.canvasElement.findFirst({
    where: { id: elementId, workspaceId },
    select: canvasElementSelect,
  });
}

export async function createCanvasElementRecord(data: {
  id?: string;
  workspaceId: string;
  type: CanvasElementType;
  posX: number;
  posY: number;
  payload: Prisma.InputJsonValue;
}) {
  return prisma.canvasElement.create({
    data: {
      ...(data.id ? { id: data.id } : {}),
      workspaceId: data.workspaceId,
      type: data.type,
      posX: data.posX,
      posY: data.posY,
      payload: data.payload,
    },
    select: canvasElementSelect,
  });
}

export async function updateCanvasElementRecord(
  elementId: string,
  data: {
    posX?: number;
    posY?: number;
    payload?: Prisma.InputJsonValue;
  },
) {
  return prisma.canvasElement.update({
    where: { id: elementId },
    data,
    select: canvasElementSelect,
  });
}

export async function deleteCanvasElementRecord(elementId: string) {
  return prisma.canvasElement.delete({
    where: { id: elementId },
    select: { id: true },
  });
}
