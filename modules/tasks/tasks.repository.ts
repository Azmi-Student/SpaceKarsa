import type {
  Prisma,
  TaskSourceType,
  TaskStatus,
} from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

const taskCardSelect = {
  id: true,
  workspaceId: true,
  title: true,
  courseTag: true,
  subtasks: true,
  deadline: true,
  status: true,
  sourceType: true,
  posX: true,
  posY: true,
  createdAt: true,
  updatedAt: true,
} as const;

export async function listTaskCardsByWorkspace(workspaceId: string) {
  return prisma.taskCard.findMany({
    where: { workspaceId },
    select: taskCardSelect,
    orderBy: { createdAt: "asc" },
  });
}

export async function findTaskCardInWorkspace(
  workspaceId: string,
  taskId: string,
) {
  return prisma.taskCard.findFirst({
    where: { id: taskId, workspaceId },
    select: taskCardSelect,
  });
}

export async function createTaskCardRecord(data: {
  id?: string;
  workspaceId: string;
  title: string;
  courseTag: string | null;
  subtasks: Prisma.InputJsonValue;
  deadline: Date | null;
  status: TaskStatus;
  sourceType: TaskSourceType;
  posX: number;
  posY: number;
}) {
  return prisma.taskCard.create({
    data: {
      ...(data.id ? { id: data.id } : {}),
      workspaceId: data.workspaceId,
      title: data.title,
      courseTag: data.courseTag,
      subtasks: data.subtasks,
      deadline: data.deadline,
      status: data.status,
      sourceType: data.sourceType,
      posX: data.posX,
      posY: data.posY,
    },
    select: taskCardSelect,
  });
}

export async function updateTaskCardRecord(
  taskId: string,
  data: {
    title?: string;
    courseTag?: string | null;
    subtasks?: Prisma.InputJsonValue;
    deadline?: Date | null;
    status?: TaskStatus;
    posX?: number;
    posY?: number;
  },
) {
  return prisma.taskCard.update({
    where: { id: taskId },
    data,
    select: taskCardSelect,
  });
}

export async function deleteTaskCardRecord(taskId: string) {
  return prisma.taskCard.delete({
    where: { id: taskId },
    select: { id: true },
  });
}
