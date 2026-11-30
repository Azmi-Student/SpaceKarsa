import type {
  CanvasElementType,
  Prisma,
  TaskSourceType,
  TaskStatus,
  WorkspaceRole,
} from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

function buildWorkspaceSummarySelect(userId: string) {
  return {
    id: true,
    title: true,
    shareToken: true,
    linkShareEnabled: true,
    linkShareRole: true,
    ownerId: true,
    createdAt: true,
    updatedAt: true,
    owner: {
      select: {
        name: true,
      },
    },
    members: {
      where: { userId },
      select: {
        accessRole: true,
      },
    },
    _count: {
      select: {
        members: true,
        taskCards: true,
        documents: true,
        canvasElements: true,
      },
    },
    canvasElements: {
      take: 24,
      select: {
        id: true,
        type: true,
        posX: true,
        posY: true,
        payload: true,
      },
    },
    taskCards: {
      take: 8,
      select: {
        id: true,
        posX: true,
        posY: true,
        status: true,
      },
    },
  } as const;
}

export async function listWorkspacesForUser(userId: string) {
  return prisma.workspace.findMany({
    where: {
      members: {
        some: { userId },
      },
    },
    select: buildWorkspaceSummarySelect(userId),
    orderBy: {
      updatedAt: "desc",
    },
  });
}

export async function findWorkspaceForMember(
  workspaceId: string,
  userId: string,
) {
  return prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: buildWorkspaceSummarySelect(userId),
  });
}

export async function findWorkspaceByShareToken(shareToken: string) {
  return prisma.workspace.findUnique({
    where: { shareToken },
    select: {
      id: true,
      title: true,
      ownerId: true,
      linkShareEnabled: true,
      linkShareRole: true,
    },
  });
}

export async function listOwnedWorkspaceTitles(ownerId: string) {
  return prisma.workspace.findMany({
    where: { ownerId },
    select: { title: true },
  });
}

export async function createWorkspaceWithCreator(data: {
  ownerId: string;
  title: string;
  shareToken: string;
  starterElements?: Array<{
    id?: string;
    type: CanvasElementType;
    posX: number;
    posY: number;
    payload: Prisma.InputJsonValue;
  }>;
  starterTaskCards?: Array<{
    title: string;
    courseTag: string | null;
    subtasks: Prisma.InputJsonValue;
    deadline: Date | null;
    status: TaskStatus;
    sourceType: TaskSourceType;
    posX: number;
    posY: number;
  }>;
}) {
  return prisma.workspace.create({
    data: {
      ownerId: data.ownerId,
      title: data.title,
      shareToken: data.shareToken,
      members: {
        create: {
          userId: data.ownerId,
          accessRole: "creator",
        },
      },
      ...(data.starterElements && data.starterElements.length > 0
        ? {
            canvasElements: {
              create: data.starterElements,
            },
          }
        : {}),
      ...(data.starterTaskCards && data.starterTaskCards.length > 0
        ? {
            taskCards: {
              create: data.starterTaskCards,
            },
          }
        : {}),
    },
    select: buildWorkspaceSummarySelect(data.ownerId),
  });
}

export async function updateWorkspaceTitle(
  workspaceId: string,
  userId: string,
  title: string,
) {
  return prisma.workspace.update({
    where: { id: workspaceId },
    data: { title },
    select: buildWorkspaceSummarySelect(userId),
  });
}

export async function deleteWorkspaceById(workspaceId: string) {
  return prisma.workspace.delete({
    where: { id: workspaceId },
    select: { id: true },
  });
}

export async function listMembersByWorkspaceId(workspaceId: string) {
  return prisma.workspaceMember.findMany({
    where: { workspaceId },
    select: {
      userId: true,
      accessRole: true,
      user: {
        select: {
          name: true,
          email: true,
          avatarUrl: true,
        },
      },
    },
    orderBy: [{ accessRole: "asc" }, { joinedAt: "asc" }],
  });
}

export async function findWorkspaceMembership(
  workspaceId: string,
  userId: string,
) {
  return prisma.workspaceMember.findUnique({
    where: {
      workspaceId_userId: { workspaceId, userId },
    },
    select: {
      workspaceId: true,
      userId: true,
      accessRole: true,
    },
  });
}

export async function addWorkspaceMemberIfAbsent(
  workspaceId: string,
  userId: string,
  accessRole: WorkspaceRole = "collaborator",
) {
  return prisma.workspaceMember.upsert({
    where: {
      workspaceId_userId: { workspaceId, userId },
    },
    create: {
      workspaceId,
      userId,
      accessRole,
    },
    update: {},
    select: {
      workspaceId: true,
      accessRole: true,
    },
  });
}

export async function findUserByEmailForInvite(email: string) {
  return prisma.user.findFirst({
    where: {
      email: {
        equals: email,
        mode: "insensitive",
      },
    },
    select: {
      id: true,
      name: true,
      email: true,
      avatarUrl: true,
      isGuest: true,
    },
  });
}

export async function upsertWorkspaceMemberRole(
  workspaceId: string,
  userId: string,
  accessRole: WorkspaceRole,
) {
  return prisma.workspaceMember.upsert({
    where: {
      workspaceId_userId: { workspaceId, userId },
    },
    create: {
      workspaceId,
      userId,
      accessRole,
    },
    update: {
      accessRole,
    },
    select: {
      workspaceId: true,
      userId: true,
      accessRole: true,
    },
  });
}

export async function updateWorkspaceMemberRoleRecord(
  workspaceId: string,
  userId: string,
  accessRole: WorkspaceRole,
) {
  return prisma.workspaceMember.update({
    where: {
      workspaceId_userId: { workspaceId, userId },
    },
    data: { accessRole },
    select: {
      workspaceId: true,
      userId: true,
      accessRole: true,
    },
  });
}

export async function removeWorkspaceMemberRecord(
  workspaceId: string,
  userId: string,
) {
  return prisma.workspaceMember.delete({
    where: {
      workspaceId_userId: { workspaceId, userId },
    },
    select: {
      userId: true,
    },
  });
}

export async function updateWorkspaceShareSettingsRecord(
  workspaceId: string,
  userId: string,
  data: {
    linkShareEnabled?: boolean;
    linkShareRole?: WorkspaceRole;
    shareToken?: string;
  },
) {
  return prisma.workspace.update({
    where: { id: workspaceId },
    data,
    select: buildWorkspaceSummarySelect(userId),
  });
}
