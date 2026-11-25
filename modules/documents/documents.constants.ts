export const DOCUMENT_TYPES = ["task", "material"] as const;

export type DocumentTypeValue = (typeof DOCUMENT_TYPES)[number];

export const DOCUMENT_TYPE_LABELS: Record<
  DocumentTypeValue,
  { label: string; description: string }
> = {
  material: {
    label: "Materi Kuliah",
    description:
      "Slide atau modul. Teksnya diindeks sebagai referensi untuk kartu tugas.",
  },
  task: {
    label: "Soal / Instruksi Tugas",
    description:
      "File soal atau instruksi. Teksnya disiapkan untuk dijadikan kartu tugas.",
  },
};

export const MAX_DOCUMENT_BYTES = 15 * 1024 * 1024;

export const ACCEPTED_FILE_INPUT =
  ".pdf,.txt,.md,application/pdf,text/plain,text/markdown";
