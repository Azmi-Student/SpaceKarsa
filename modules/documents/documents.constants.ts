import type { Locale } from "@/lib/i18n/types";

export const DOCUMENT_TYPES = ["task", "material"] as const;

export type DocumentTypeValue = (typeof DOCUMENT_TYPES)[number];

export const DOCUMENT_TYPE_LABELS: Record<
  DocumentTypeValue,
  {
    label: string;
    labelId: string;
    description: string;
    descriptionId: string;
  }
> = {
  material: {
    label: "Course Material",
    labelId: "Materi Kuliah",
    description:
      "Slides or readings. Text is indexed as reference material for task cards.",
    descriptionId:
      "Slide atau modul. Teksnya diindeks sebagai referensi untuk kartu tugas.",
  },
  task: {
    label: "Assignment / Brief",
    labelId: "Soal / Instruksi Tugas",
    description:
      "Assignment prompts or instructions. Text is prepared to generate task cards.",
    descriptionId:
      "File soal atau instruksi. Teksnya disiapkan untuk dijadikan kartu tugas.",
  },
};

export function getDocumentTypeLabel(
  type: DocumentTypeValue,
  locale: Locale = "en",
): { label: string; description: string } {
  const entry = DOCUMENT_TYPE_LABELS[type];
  return locale === "id"
    ? { label: entry.labelId, description: entry.descriptionId }
    : { label: entry.label, description: entry.description };
}

export const MAX_DOCUMENT_BYTES = 15 * 1024 * 1024;

export const ACCEPTED_FILE_INPUT =
  ".pdf,.txt,.md,application/pdf,text/plain,text/markdown";
