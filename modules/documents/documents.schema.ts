import { z } from "zod";
import { DOCUMENT_TYPES } from "./documents.constants";

export const uploadDocumentFieldsSchema = z.object({
  docType: z.enum(DOCUMENT_TYPES, {
    message: "Pilih jenis dokumen: materi kuliah atau soal tugas.",
  }),
});

export type UploadDocumentFields = z.infer<typeof uploadDocumentFieldsSchema>;

export const documentIdSchema = z.string().uuid("ID dokumen tidak valid");

export type DocumentFileKind = "pdf" | "text";

export interface DocumentItem {
  id: string;
  workspaceId: string;
  fileName: string;
  fileKind: DocumentFileKind;
  docType: (typeof DOCUMENT_TYPES)[number];
  pageCount: number;
  chunkCount: number;
  createdAt: string;
}
