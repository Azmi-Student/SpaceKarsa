import { randomBytes, randomUUID } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors";
import { deleteStoredDirectory } from "@/lib/storage";
import { resolveStickyPreviewHex } from "@/modules/canvas/canvas.constants";
import { buildCanvasTemplateElements } from "@/modules/canvas/canvas.templates";
import {
  addWorkspaceMemberIfAbsent,
  createWorkspaceWithCreator,
  deleteWorkspaceById,
  findUserByEmailForInvite,
  findWorkspaceByShareToken,
  findWorkspaceForMember,
  findWorkspaceMembership,
  listMembersByWorkspaceId,
  listOwnedWorkspaceTitles,
  listWorkspacesForUser,
  removeWorkspaceMemberRecord,
  updateWorkspaceMemberRoleRecord,
  updateWorkspaceShareSettingsRecord,
  updateWorkspaceTitle,
  upsertWorkspaceMemberRole,
} from "./workspaces.repository";
import {
  memberUserIdSchema,
  shareTokenSchema,
  workspaceIdSchema,
  type CreateWorkspaceInput,
  type InviteMemberInput,
  type RenameWorkspaceInput,
  type UpdateMemberRoleInput,
  type UpdateShareSettingsInput,
  type WorkspaceMemberSummary,
  type WorkspacePreviewItem,
  type WorkspaceSummary,
} from "./workspaces.schema";

type WorkspaceRow = Awaited<ReturnType<typeof listWorkspacesForUser>>[number];

function buildWorkspacePreview(row: WorkspaceRow): WorkspacePreviewItem[] {
  type RawBox = {
    id: string;
    variant: "sticky" | "text" | "document" | "task";
    x: number;
    y: number;
    w: number;
    h: number;
    fill: string;
    stroke: string;
  };
  type RawLine = {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    stroke: string;
  };

  const boxes: RawBox[] = [];
  const boxById = new Map<string, RawBox>();

  for (const el of row.canvasElements) {
    const payload =
      el.payload && typeof el.payload === "object"
        ? (el.payload as Record<string, unknown>)
        : {};

    if (el.type === "sticky") {
      const colorKey =
        typeof payload.color === "string" ? payload.color : "amber";
      const palette = resolveStickyPreviewHex(colorKey);
      const w = typeof payload.width === "number" ? payload.width : 224;
      const h = typeof payload.height === "number" ? payload.height : 184;
      const box: RawBox = {
        id: el.id,
        variant: "sticky",
        x: el.posX,
        y: el.posY,
        w,
        h,
        fill: palette.fill,
        stroke: palette.stroke,
      };
      boxes.push(box);
      boxById.set(el.id, box);
    } else if (el.type === "text") {
      const content = typeof payload.content === "string" ? payload.content : "";
      const fontSize = typeof payload.fontSize === "number" ? payload.fontSize : 20;
      const w = Math.min(540, Math.max(120, content.length * fontSize * 0.48));
      const h = Math.max(24, fontSize * 1.4);
      const bgHex =
        typeof payload.backgroundColor === "string" &&
        /^#[0-9a-fA-F]{6}$/.test(payload.backgroundColor)
          ? payload.backgroundColor
          : "#d4d4d8";
      const box: RawBox = {
        id: el.id,
        variant: "text",
        x: el.posX,
        y: el.posY,
        w,
        h,
        fill: bgHex,
        stroke: "transparent",
      };
      boxes.push(box);
      boxById.set(el.id, box);
    } else if (el.type === "document") {
      const box: RawBox = {
        id: el.id,
        variant: "document",
        x: el.posX,
        y: el.posY,
        w: 272,
        h: 160,
        fill: "#ffffff",
        stroke: "#cbd5e1",
      };
      boxes.push(box);
      boxById.set(el.id, box);
    }
  }

  for (const card of row.taskCards) {
    const box: RawBox = {
      id: card.id,
      variant: "task",
      x: card.posX,
      y: card.posY,
      w: 316,
      h: 240,
      fill: "#ffffff",
      stroke: card.status === "done" ? "#10b981" : "#6366f1",
    };
    boxes.push(box);
    boxById.set(card.id, box);
  }

  const lines: RawLine[] = [];
  for (const el of row.canvasElements) {
    if (el.type !== "connector") continue;
    const payload =
      el.payload && typeof el.payload === "object"
        ? (el.payload as Record<string, unknown>)
        : {};
    const fromId =
      typeof payload.fromElementId === "string" ? payload.fromElementId : null;
    const toId =
      typeof payload.toElementId === "string" ? payload.toElementId : null;
    const stroke =
      typeof payload.color === "string" ? payload.color : "#6366f1";

    const fromBox = fromId ? boxById.get(fromId) : undefined;
    const toBox = toId ? boxById.get(toId) : undefined;

    if (fromBox && toBox) {
      lines.push({
        x1: fromBox.x + fromBox.w / 2,
        y1: fromBox.y + fromBox.h / 2,
        x2: toBox.x + toBox.w / 2,
        y2: toBox.y + toBox.h / 2,
        stroke,
      });
    } else if (
      typeof payload.x1 === "number" &&
      typeof payload.y1 === "number" &&
      typeof payload.x2 === "number" &&
      typeof payload.y2 === "number"
    ) {
      lines.push({
        x1: payload.x1,
        y1: payload.y1,
        x2: payload.x2,
        y2: payload.y2,
        stroke,
      });
    }
  }

  if (boxes.length === 0 && lines.length === 0) {
    return [];
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const b of boxes) {
    if (b.x < minX) minX = b.x;
    if (b.y < minY) minY = b.y;
    if (b.x + b.w > maxX) maxX = b.x + b.w;
    if (b.y + b.h > maxY) maxY = b.y + b.h;
  }
  for (const l of lines) {
    minX = Math.min(minX, l.x1, l.x2);
    minY = Math.min(minY, l.y1, l.y2);
    maxX = Math.max(maxX, l.x1, l.x2);
    maxY = Math.max(maxY, l.y1, l.y2);
  }

  const viewW = 240;
  const viewH = 82;
  const pad = 10;
  const contentW = Math.max(120, maxX - minX);
  const contentH = Math.max(80, maxY - minY);
  const scale = Math.min((viewW - pad * 2) / contentW, (viewH - pad * 2) / contentH);
  const offsetX = (viewW - contentW * scale) / 2 - minX * scale;
  const offsetY = (viewH - contentH * scale) / 2 - minY * scale;

  const result: WorkspacePreviewItem[] = [];

  for (const l of lines) {
    result.push({
      kind: "line",
      x1: Math.round((l.x1 * scale + offsetX) * 10) / 10,
      y1: Math.round((l.y1 * scale + offsetY) * 10) / 10,
      x2: Math.round((l.x2 * scale + offsetX) * 10) / 10,
      y2: Math.round((l.y2 * scale + offsetY) * 10) / 10,
      stroke: l.stroke,
    });
  }

  for (const b of boxes) {
    result.push({
      kind: "box",
      variant: b.variant,
      x: Math.round((b.x * scale + offsetX) * 10) / 10,
      y: Math.round((b.y * scale + offsetY) * 10) / 10,
      w: Math.max(4, Math.round(b.w * scale * 10) / 10),
      h: Math.max(3, Math.round(b.h * scale * 10) / 10),
      fill: b.fill,
      stroke: b.stroke,
    });
  }

  return result;
}

function toWorkspaceSummary(row: WorkspaceRow): WorkspaceSummary {
  const membership = row.members[0];
  return {
    id: row.id,
    title: row.title,
    shareToken: row.shareToken,
    linkShareEnabled: row.linkShareEnabled,
    linkShareRole: row.linkShareRole,
    ownerId: row.ownerId,
    ownerName: row.owner.name,
    accessRole: membership?.accessRole ?? "collaborator",
    memberCount: row._count.members,
    taskCardCount: row._count.taskCards,
    documentCount: row._count.documents,
    elementCount: row._count.canvasElements,
    previewItems: buildWorkspacePreview(row),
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

export async function assertWorkspaceWriteAccess(
  workspaceId: string,
  userId: string,
): Promise<WorkspaceSummary> {
  const { workspace, membership } = await assertWorkspaceAccess(
    workspaceId,
    userId,
  );
  if (membership.accessRole === "viewer") {
    throw new ForbiddenError(
      "Akses kamu hanya Lihat (Viewer). Hubungi pemilik kanvas untuk izin Edit.",
    );
  }
  return toWorkspaceSummary(workspace);
}

async function listFormattedMembers(
  workspaceId: string,
): Promise<WorkspaceMemberSummary[]> {
  const rows = await listMembersByWorkspaceId(workspaceId);
  return rows.map((row) => ({
    userId: row.userId,
    name: row.user.name,
    email: row.user.email,
    avatarUrl: row.user.avatarUrl,
    accessRole: row.accessRole,
  }));
}

export async function listWorkspaceMembersForUser(
  workspaceId: string,
  userId: string,
): Promise<WorkspaceMemberSummary[]> {
  const { workspace } = await assertWorkspaceAccess(workspaceId, userId);
  return listFormattedMembers(workspace.id);
}

function extractShareToken(rawInput: string): string {
  const trimmed = rawInput.trim();
  const match = trimmed.match(/\/join\/([A-Za-z0-9_-]+)/);
  if (match?.[1]) {
    return match[1];
  }
  if (/^[A-Za-z0-9_-]+$/.test(trimmed)) {
    return trimmed;
  }
  throw new ValidationError(
    "Format Share Link tidak dikenali. Tempel tautan /join/... atau kode token.",
  );
}

function resolveUniqueWorkspaceTitle(
  desiredTitle: string,
  existingTitles: string[],
): string {
  const taken = new Set(existingTitles.map((t) => t.trim().toLowerCase()));
  if (!taken.has(desiredTitle.toLowerCase())) {
    return desiredTitle;
  }

  let suffix = 2;
  while (suffix < 1000) {
    const suffixText = ` (${suffix})`;
    const maxBaseLen = Math.max(1, 100 - suffixText.length);
    const candidate = `${desiredTitle.slice(0, maxBaseLen)}${suffixText}`;
    if (!taken.has(candidate.toLowerCase())) {
      return candidate;
    }
    suffix += 1;
  }

  return desiredTitle;
}

export async function createWorkspace(
  userId: string,
  input: CreateWorkspaceInput,
  locale: "en" | "id" = "en",
): Promise<WorkspaceSummary> {
  const existingRows = await listOwnedWorkspaceTitles(userId);
  const uniqueTitle = resolveUniqueWorkspaceTitle(
    input.title,
    existingRows.map((row) => row.title),
  );
  const starterElements = buildCanvasTemplateElements(
    input.template,
    100,
    64,
    locale,
  ).map((item) => ({
    ...(item.id ? { id: item.id } : {}),
    type: item.type,
    posX: item.posX,
    posY: item.posY,
    payload: item.payload as Prisma.InputJsonValue,
  }));
  const created = await createWorkspaceWithCreator({
    ownerId: userId,
    title: uniqueTitle,
    shareToken: generateShareToken(),
    starterElements,
  });
  return toWorkspaceSummary(created);
}

export async function createGuestDemoWorkspace(
  userId: string,
  userName: string,
  locale: "en" | "id" = "en",
): Promise<WorkspaceSummary> {
  const isId = locale === "id";
  const starterElements = buildCanvasTemplateElements(
    "group_task",
    80,
    64,
    locale,
  ).map((item) => ({
    ...(item.id ? { id: item.id } : {}),
    type: item.type,
    posX: item.posX,
    posY: item.posY,
    payload: item.payload as Prisma.InputJsonValue,
  }));

  const demoDeadline = new Date();
  demoDeadline.setDate(demoDeadline.getDate() + 2);
  demoDeadline.setHours(23, 59, 0, 0);

  const demoSubtasks = [
    {
      id: randomUUID(),
      text: isId
        ? "Analisis kebutuhan skalabilitas Managed DBaaS vs Self-Managed"
        : "Compare Managed DBaaS vs Self-Managed scalability trade-offs",
      done: true,
      assigneeName: userName,
    },
    {
      id: randomUUID(),
      text: isId
        ? "Buat diagram arsitektur replikasi PostgreSQL di kanvas"
        : "Sketch the PostgreSQL replication architecture on the canvas",
      done: true,
      assigneeName: userName,
    },
    {
      id: randomUUID(),
      text: isId
        ? "Drop slide PDF materi kuliah ke kanvas sebagai referensi tim"
        : "Drop lecture PDF slides onto the canvas as team references",
      done: false,
    },
    {
      id: randomUUID(),
      text: isId
        ? "Susun 5 slide ringkasan perbandingan biaya & latensi"
        : "Draft 5 summary slides comparing cost & latency metrics",
      done: false,
    },
    {
      id: randomUUID(),
      text: isId
        ? "Bagikan Share Link ke anggota kelompok untuk review akhir"
        : "Share the workspace link with teammates for final review",
      done: false,
    },
  ];

  const created = await createWorkspaceWithCreator({
    ownerId: userId,
    title: isId
      ? "Demo SpaceKarsa — Cloud Computing"
      : "SpaceKarsa Demo — Cloud Computing",
    shareToken: generateShareToken(),
    starterElements,
    starterTaskCards: [
      {
        title: isId
          ? "Tugas Kelompok: Arsitektur Database di Cloud"
          : "Group Project: Cloud Database Architecture",
        courseTag: "Cloud Computing",
        subtasks: demoSubtasks as Prisma.InputJsonValue,
        deadline: demoDeadline,
        status: "in_progress",
        sourceType: "drop",
        posX: 1020,
        posY: 160,
      },
    ],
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

  const existingMembership = await findWorkspaceMembership(
    workspace.id,
    userId,
  );

  if (!existingMembership) {
    if (!workspace.linkShareEnabled) {
      throw new ForbiddenError(
        "Akses melalui Share Link sedang dibatasi oleh pemilik kanvas. Minta pemilik mengundangmu lewat email atau mengaktifkan akses link.",
      );
    }

    const grantedRole =
      workspace.linkShareRole === "viewer" ? "viewer" : "collaborator";
    await addWorkspaceMemberIfAbsent(workspace.id, userId, grantedRole);
  }

  return {
    workspaceId: workspace.id,
    title: workspace.title,
  };
}

export async function joinWorkspaceByLinkOrToken(
  linkOrToken: string,
  userId: string,
): Promise<{ workspaceId: string; title: string }> {
  const token = extractShareToken(linkOrToken);
  return joinWorkspaceByShareToken(token, userId);
}

export async function inviteWorkspaceMemberByEmail(
  workspaceId: string,
  actorUserId: string,
  input: InviteMemberInput,
): Promise<{ members: WorkspaceMemberSummary[]; invitedName: string }> {
  const { workspace, membership } = await assertWorkspaceAccess(
    workspaceId,
    actorUserId,
  );

  if (membership.accessRole !== "creator") {
    throw new ForbiddenError(
      "Hanya pemilik kanvas yang dapat mengundang anggota lewat email.",
    );
  }

  const targetUser = await findUserByEmailForInvite(input.email);
  if (!targetUser || targetUser.isGuest) {
    throw new NotFoundError(
      `Akun dengan email ${input.email} belum terdaftar di SpaceKarsa. Minta temanmu mendaftar dulu atau bagikan Share Link.`,
    );
  }

  if (targetUser.id === workspace.ownerId) {
    throw new ValidationError("Pemilik kanvas sudah memiliki akses penuh.");
  }

  await upsertWorkspaceMemberRole(workspace.id, targetUser.id, input.accessRole);
  const members = await listFormattedMembers(workspace.id);

  return { members, invitedName: targetUser.name };
}

export async function updateWorkspaceMemberRole(
  workspaceId: string,
  actorUserId: string,
  rawTargetUserId: string,
  input: UpdateMemberRoleInput,
): Promise<{ members: WorkspaceMemberSummary[] }> {
  const targetUserId = memberUserIdSchema.parse(rawTargetUserId);
  const { workspace, membership } = await assertWorkspaceAccess(
    workspaceId,
    actorUserId,
  );

  if (membership.accessRole !== "creator") {
    throw new ForbiddenError(
      "Hanya pemilik kanvas yang dapat mengubah izin akses anggota.",
    );
  }

  if (targetUserId === workspace.ownerId) {
    throw new ValidationError("Peran pemilik kanvas tidak dapat diubah.");
  }

  const targetMembership = await findWorkspaceMembership(
    workspace.id,
    targetUserId,
  );
  if (!targetMembership) {
    throw new NotFoundError("Anggota tidak ditemukan di kanvas ini.");
  }

  await updateWorkspaceMemberRoleRecord(
    workspace.id,
    targetUserId,
    input.accessRole,
  );
  const members = await listFormattedMembers(workspace.id);
  return { members };
}

export async function removeWorkspaceMember(
  workspaceId: string,
  actorUserId: string,
  rawTargetUserId: string,
): Promise<{
  removedUserId: string;
  selfRemoved: boolean;
  members: WorkspaceMemberSummary[];
}> {
  const targetUserId = memberUserIdSchema.parse(rawTargetUserId);
  const { workspace, membership } = await assertWorkspaceAccess(
    workspaceId,
    actorUserId,
  );

  if (targetUserId === workspace.ownerId) {
    throw new ValidationError("Pemilik kanvas tidak dapat dikeluarkan.");
  }

  const isSelfLeave = targetUserId === actorUserId;
  if (!isSelfLeave && membership.accessRole !== "creator") {
    throw new ForbiddenError(
      "Hanya pemilik kanvas yang dapat mengeluarkan anggota lain.",
    );
  }

  const targetMembership = await findWorkspaceMembership(
    workspace.id,
    targetUserId,
  );
  if (!targetMembership) {
    throw new NotFoundError("Anggota tidak ditemukan di kanvas ini.");
  }

  await removeWorkspaceMemberRecord(workspace.id, targetUserId);
  const members = isSelfLeave ? [] : await listFormattedMembers(workspace.id);

  return {
    removedUserId: targetUserId,
    selfRemoved: isSelfLeave,
    members,
  };
}

export async function updateWorkspaceShareSettings(
  workspaceId: string,
  actorUserId: string,
  input: UpdateShareSettingsInput,
): Promise<WorkspaceSummary> {
  const { workspace, membership } = await assertWorkspaceAccess(
    workspaceId,
    actorUserId,
  );

  if (membership.accessRole !== "creator") {
    throw new ForbiddenError(
      "Hanya pemilik kanvas yang dapat mengubah pengaturan bagikan.",
    );
  }

  const updated = await updateWorkspaceShareSettingsRecord(
    workspace.id,
    actorUserId,
    {
      ...(input.linkShareEnabled !== undefined
        ? { linkShareEnabled: input.linkShareEnabled }
        : {}),
      ...(input.linkShareRole !== undefined
        ? { linkShareRole: input.linkShareRole }
        : {}),
      ...(input.regenerateToken ? { shareToken: generateShareToken() } : {}),
    },
  );

  return toWorkspaceSummary(updated);
}
