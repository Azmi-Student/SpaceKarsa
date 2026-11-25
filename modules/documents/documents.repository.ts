import type { DocumentType } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

const documentSelect = {
  id: true,
  workspaceId: true,
  fileName: true,
  fileUrl: true,
  docType: true,
  pageCount: true,
  createdAt: true,
  _count: {
    select: { chunks: true },
  },
} as const;

export async function createDocumentWithChunks(data: {
  id: string;
  workspaceId: string;
  fileName: string;
  fileUrl: string;
  docType: DocumentType;
  pageCount: number;
  chunks: Array<{ pageNumber: number; contentText: string }>;
}) {
  return prisma.document.create({
    data: {
      id: data.id,
      workspaceId: data.workspaceId,
      fileName: data.fileName,
      fileUrl: data.fileUrl,
      docType: data.docType,
      pageCount: data.pageCount,
      chunks: { create: data.chunks },
    },
    select: documentSelect,
  });
}

export async function findDocumentInWorkspace(
  workspaceId: string,
  documentId: string,
) {
  return prisma.document.findFirst({
    where: { id: documentId, workspaceId },
    select: documentSelect,
  });
}

export async function findDocumentWithChunks(
  workspaceId: string,
  documentId: string,
) {
  return prisma.document.findFirst({
    where: { id: documentId, workspaceId },
    select: {
      id: true,
      fileName: true,
      docType: true,
      chunks: {
        select: {
          pageNumber: true,
          contentText: true,
        },
        orderBy: [{ pageNumber: "asc" }, { createdAt: "asc" }],
      },
    },
  });
}

export async function deleteDocumentRecord(documentId: string) {
  return prisma.document.delete({
    where: { id: documentId },
    select: { id: true },
  });
}
