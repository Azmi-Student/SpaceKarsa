import { prisma } from "@/lib/prisma";

function buildWorkspaceSummarySelect(userId: string) {
  return {
    id: true,
    title: true,
    shareToken: true,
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
    },
  });
}

export async function createWorkspaceWithCreator(data: {
  ownerId: string;
  title: string;
  shareToken: string;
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

export async function addWorkspaceCollaboratorIfAbsent(
  workspaceId: string,
  userId: string,
) {
  return prisma.workspaceMember.upsert({
    where: {
      workspaceId_userId: { workspaceId, userId },
    },
    create: {
      workspaceId,
      userId,
      accessRole: "collaborator",
    },
    update: {},
    select: {
      workspaceId: true,
      accessRole: true,
    },
  });
}
