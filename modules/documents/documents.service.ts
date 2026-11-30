import { randomUUID } from "node:crypto";
import path from "node:path";
import {
  chunkPages,
  extractPdfPages,
  extractPlainTextPages,
  type ParsedPage,
} from "@/lib/document-parser";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { deleteStoredFile, readStoredFile, saveStoredFile } from "@/lib/storage";
import {
  assertWorkspaceWriteAccess,
  getWorkspaceForUser,
} from "@/modules/workspaces/workspaces.service";
import { MAX_DOCUMENT_BYTES } from "./documents.constants";
import {
  createDocumentWithChunks,
  deleteDocumentRecord,
  findDocumentInWorkspace,
  findDocumentWithChunks,
} from "./documents.repository";
import {
  documentIdSchema,
  type DocumentFileKind,
  type DocumentItem,
  type UploadDocumentFields,
} from "./documents.schema";

type DocumentRow = NonNullable<Awaited<ReturnType<typeof findDocumentInWorkspace>>>;

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46];
const TEXT_EXTENSIONS = new Set([".txt", ".md"]);

function isPdfBytes(bytes: Uint8Array): boolean {
  return PDF_MAGIC.every((byte, index) => bytes[index] === byte);
}

function detectFileKind(fileName: string, bytes: Uint8Array): DocumentFileKind {
  const extension = path.extname(fileName).toLowerCase();

  if (extension === ".pdf" && isPdfBytes(bytes)) {
    return "pdf";
  }

  if (TEXT_EXTENSIONS.has(extension)) {
    return "text";
  }

  throw new ValidationError(
    "Format belum didukung. Gunakan PDF atau file teks (.txt, .md). Foto dan gambar akan didukung lewat Camera Scan.",
  );
}

function sanitizeFileName(rawName: string): string {
  const base = path.basename(rawName).trim();
  return (base || "dokumen").slice(0, 200);
}

function fileKindFromStorageKey(storageKey: string): DocumentFileKind {
  return storageKey.endsWith(".pdf") ? "pdf" : "text";
}

function toDocumentItem(row: DocumentRow): DocumentItem {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    fileName: row.fileName,
    fileKind: fileKindFromStorageKey(row.fileUrl),
    docType: row.docType,
    pageCount: row.pageCount,
    chunkCount: row._count.chunks,
    createdAt: row.createdAt.toISOString(),
  };
}

async function parseDocumentPages(
  kind: DocumentFileKind,
  bytes: Uint8Array,
): Promise<ParsedPage[]> {
  if (kind === "text") {
    return extractPlainTextPages(bytes);
  }

  try {
    return await extractPdfPages(bytes);
  } catch {
    throw new ValidationError(
      "PDF tidak dapat dibaca. Pastikan file tidak rusak atau dilindungi password.",
    );
  }
}

export async function uploadWorkspaceDocument(
  workspaceId: string,
  userId: string,
  file: File,
  fields: UploadDocumentFields,
): Promise<DocumentItem> {
  const workspace = await assertWorkspaceWriteAccess(workspaceId, userId);

  if (file.size === 0) {
    throw new ValidationError("File kosong dan tidak dapat diunggah.");
  }
  if (file.size > MAX_DOCUMENT_BYTES) {
    throw new ValidationError(
      `Ukuran file maksimal ${MAX_DOCUMENT_BYTES / 1024 / 1024} MB.`,
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const fileName = sanitizeFileName(file.name);
  const kind = detectFileKind(fileName, bytes);
  const pages = await parseDocumentPages(kind, bytes);
  const chunks = chunkPages(pages);

  const documentId = randomUUID();
  const storageKey = `${workspace.id}/${documentId}.${kind === "pdf" ? "pdf" : "txt"}`;

  await saveStoredFile(storageKey, bytes);

  try {
    const created = await createDocumentWithChunks({
      id: documentId,
      workspaceId: workspace.id,
      fileName,
      fileUrl: storageKey,
      docType: fields.docType,
      pageCount: Math.max(1, pages.length),
      chunks,
    });
    return toDocumentItem(created);
  } catch (error) {
    await deleteStoredFile(storageKey).catch(() => undefined);
    throw error;
  }
}

export async function getWorkspaceDocumentFile(
  workspaceId: string,
  documentId: string,
  userId: string,
): Promise<{ bytes: Buffer; fileName: string; kind: DocumentFileKind }> {
  const workspace = await getWorkspaceForUser(workspaceId, userId);
  const document = await findDocumentInWorkspace(
    workspace.id,
    documentIdSchema.parse(documentId),
  );

  if (!document) {
    throw new NotFoundError("Dokumen tidak ditemukan.");
  }

  try {
    const bytes = await readStoredFile(document.fileUrl);
    return {
      bytes,
      fileName: document.fileName,
      kind: fileKindFromStorageKey(document.fileUrl),
    };
  } catch {
    throw new NotFoundError("File dokumen tidak ditemukan di penyimpanan.");
  }
}

export async function assertWorkspaceDocumentExists(
  workspaceId: string,
  documentId: string,
): Promise<void> {
  const document = await findDocumentInWorkspace(workspaceId, documentId);
  if (!document) {
    throw new NotFoundError("Dokumen tidak ditemukan di kanvas ini.");
  }
}

export async function getWorkspaceDocumentText(
  workspaceId: string,
  documentId: string,
  userId: string,
): Promise<{ id: string; fileName: string; text: string }> {
  const workspace = await getWorkspaceForUser(workspaceId, userId);
  const parsedDocId = documentIdSchema.parse(documentId);
  const document = await findDocumentWithChunks(workspace.id, parsedDocId);

  if (!document) {
    throw new NotFoundError("Dokumen tidak ditemukan di kanvas ini.");
  }

  const combinedText = document.chunks
    .map((chunk) => `[Halaman ${chunk.pageNumber}]\n${chunk.contentText}`)
    .join("\n\n")
    .trim();

  if (!combinedText) {
    throw new ValidationError(
      "Dokumen ini tidak memiliki teks yang dapat diekstrak.",
    );
  }

  return {
    id: document.id,
    fileName: document.fileName,
    text: combinedText,
  };
}

export async function deleteWorkspaceDocument(
  workspaceId: string,
  documentId: string,
  userId: string,
): Promise<void> {
  const workspace = await assertWorkspaceWriteAccess(workspaceId, userId);
  const document = await findDocumentInWorkspace(
    workspace.id,
    documentIdSchema.parse(documentId),
  );

  if (!document) {
    return;
  }

  await deleteDocumentRecord(document.id);
  await deleteStoredFile(document.fileUrl).catch(() => undefined);
}
