import { prisma } from "@/lib/prisma";

const publicUserSelect = {
  id: true,
  email: true,
  name: true,
  avatarUrl: true,
  isGuest: true,
} as const;

export async function findUserById(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: publicUserSelect,
  });
}

export async function findUserAuthByEmail(email: string) {
  return prisma.user.findUnique({
    where: { email },
    select: {
      ...publicUserSelect,
      passwordHash: true,
    },
  });
}

export async function createEmailUser(data: {
  name: string;
  email: string;
  passwordHash: string;
}) {
  return prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      passwordHash: data.passwordHash,
      isGuest: false,
    },
    select: publicUserSelect,
  });
}

export async function createGuestUser(name: string) {
  return prisma.user.create({
    data: {
      name,
      isGuest: true,
    },
    select: publicUserSelect,
  });
}

export async function upsertGoogleUser(data: {
  email: string;
  name: string;
  avatarUrl: string | null;
}) {
  const existing = await prisma.user.findUnique({
    where: { email: data.email },
    select: publicUserSelect,
  });

  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data: {
        isGuest: false,
        ...(data.avatarUrl ? { avatarUrl: data.avatarUrl } : {}),
      },
      select: publicUserSelect,
    });
  }

  return prisma.user.create({
    data: {
      email: data.email,
      name: data.name,
      avatarUrl: data.avatarUrl,
      isGuest: false,
    },
    select: publicUserSelect,
  });
}
