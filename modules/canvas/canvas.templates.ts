import type { CanvasElementType } from "@/generated/prisma/client";
import type { CanvasElementPayload } from "./canvas.schema";

export const CANVAS_TEMPLATE_IDS = [
  "blank",
  "group_task",
  "lecture_notes",
  "mindmap",
  "exam_prep",
  "flowchart",
  "project_roadmap",
  "swot_matrix",
  "presentation_outline",
] as const;

export type CanvasTemplateId = (typeof CANVAS_TEMPLATE_IDS)[number];

export interface CanvasTemplateMeta {
  id: CanvasTemplateId;
  title: string;
  defaultName: string;
  description: string;
}

export const CANVAS_TEMPLATE_LIST: CanvasTemplateMeta[] = [
  {
    id: "blank",
    title: "Kanvas Kosong",
    defaultName: "Untitled Canvas",
    description: "Ruang bebas untuk coretan, sticky note, dan dokumen.",
  },
  {
    id: "group_task",
    title: "Tugas Kelompok",
    defaultName: "Diskusi Tugas Kelompok",
    description: "Brief soal, pembagian peran, eksekusi, dan review tim.",
  },
  {
    id: "lecture_notes",
    title: "Catatan Kuliah",
    defaultName: "Catatan Kuliah",
    description: "Tata letak Cornell: konsep kunci, ringkasan, dan pertanyaan.",
  },
  {
    id: "mindmap",
    title: "Mindmap Konsep",
    defaultName: "Mindmap Materi",
    description: "Topik utama di tengah terhubung panah ke 4 cabang inti.",
  },
  {
    id: "exam_prep",
    title: "Persiapan UTS / UAS",
    defaultName: "Persiapan Ujian",
    description: "Evaluasi 3 kolom pemahaman materi dan target sprint H-3.",
  },
  {
    id: "flowchart",
    title: "Flowchart Sistem",
    defaultName: "Alur Sistem & Flowchart",
    description: "Diagram alur input, proses, percabangan, dan output.",
  },
  {
    id: "project_roadmap",
    title: "Rencana Proyek & Skripsi",
    defaultName: "Roadmap Proyek",
    description: "Latar belakang, rumusan, metodologi, dan timeline milestone.",
  },
  {
    id: "swot_matrix",
    title: "Analisis SWOT (2×2)",
    defaultName: "Analisis SWOT",
    description: "Kuadran Strengths, Weaknesses, Opportunities, dan Threats.",
  },
  {
    id: "presentation_outline",
    title: "Outline Presentasi",
    defaultName: "Alur Slide Presentasi",
    description: "Urutan slide dari pembuka, masalah, solusi, demo, ke penutup.",
  },
];

export interface TemplateElementBlueprint {
  id?: string;
  type: CanvasElementType;
  posX: number;
  posY: number;
  payload: CanvasElementPayload;
}

export function buildCanvasTemplateElements(
  template: CanvasTemplateId,
  originX = 100,
  originY = 64,
): TemplateElementBlueprint[] {
  if (template === "group_task") {
    const briefId = crypto.randomUUID();
    const roleId = crypto.randomUUID();
    const execId = crypto.randomUUID();
    const deadlineId = crypto.randomUUID();

    return [
      {
        type: "text",
        posX: originX,
        posY: originY,
        payload: {
          kind: "text",
          content: "Alur Kerja Tugas Kelompok",
          fontSize: 28,
          color: "#18181b",
        },
      },
      {
        type: "text",
        posX: originX,
        posY: originY + 42,
        payload: {
          kind: "text",
          content:
            "Tip: Seret file soal PDF ke kanvas, lalu klik Karsa AI untuk memecah checklist tugas otomatis.",
          fontSize: 15,
          color: "#4f46e5",
        },
      },
      {
        id: briefId,
        type: "sticky",
        posX: originX,
        posY: originY + 96,
        payload: {
          kind: "sticky",
          content:
            "1. Brief & Tujuan Soal\n• Masalah utama yang dibahas:\n• Format output (PDF / Slide / Repo):\n• Kriteria penilaian dosen:",
          color: "amber",
          width: 256,
          height: 212,
        },
      },
      {
        id: roleId,
        type: "sticky",
        posX: originX + 332,
        posY: originY + 96,
        payload: {
          kind: "sticky",
          content:
            "2. Pembagian Peran Tim\n• Ketua / Integrasi:\n• Riset & Materi:\n• Implementasi / Slide:\n• QA & Final Check:",
          color: "sky",
          width: 256,
          height: 212,
        },
      },
      {
        id: execId,
        type: "sticky",
        posX: originX + 664,
        posY: originY + 96,
        payload: {
          kind: "sticky",
          content:
            "3. Eksekusi & Review\n• Gabungkan hasil tiap anggota\n• Cek ulang rubrik penilaian\n• Latihan presentasi 2–5 menit",
          color: "emerald",
          width: 256,
          height: 212,
        },
      },
      {
        id: deadlineId,
        type: "sticky",
        posX: originX + 332,
        posY: originY + 356,
        payload: {
          kind: "sticky",
          content:
            "Tenggat & Kendala\n• Target draft selesai:\n• Deadline pengumpulan LMS:\n• Catatan hambatan tim:",
          color: "rose",
          width: 256,
          height: 208,
        },
      },
      {
        type: "connector",
        posX: originX + 256,
        posY: originY + 200,
        payload: {
          kind: "connector",
          fromElementId: briefId,
          toElementId: roleId,
          label: "bagi tugas",
          color: "#4f46e5",
        },
      },
      {
        type: "connector",
        posX: originX + 588,
        posY: originY + 200,
        payload: {
          kind: "connector",
          fromElementId: roleId,
          toElementId: execId,
          label: "kerjakan",
          color: "#059669",
        },
      },
      {
        type: "connector",
        posX: originX + 460,
        posY: originY + 312,
        payload: {
          kind: "connector",
          fromElementId: roleId,
          toElementId: deadlineId,
          label: "pantau target",
          color: "#dc2626",
        },
      },
    ];
  }

  if (template === "lecture_notes") {
    const keywordId = crypto.randomUUID();
    const summaryId = crypto.randomUUID();
    const exampleId = crypto.randomUUID();
    const questionId = crypto.randomUUID();

    return [
      {
        type: "text",
        posX: originX,
        posY: originY,
        payload: {
          kind: "text",
          content: "Catatan Kuliah — Metode Cornell Visual",
          fontSize: 28,
          color: "#18181b",
        },
      },
      {
        type: "text",
        posX: originX,
        posY: originY + 42,
        payload: {
          kind: "text",
          content:
            "Mata Kuliah: [Isi Nama MK]  ·  Pertemuan ke-[X]  ·  Seret slide PDF kuliah di samping catatan ini.",
          fontSize: 15,
          color: "#4f46e5",
        },
      },
      {
        id: keywordId,
        type: "sticky",
        posX: originX,
        posY: originY + 96,
        payload: {
          kind: "sticky",
          content:
            "Istilah & Konsep Kunci\n• Kata kunci 1:\n• Kata kunci 2:\n• Rumus / teorema utama:",
          color: "indigo",
          width: 248,
          height: 256,
        },
      },
      {
        id: summaryId,
        type: "sticky",
        posX: originX + 324,
        posY: originY + 96,
        payload: {
          kind: "sticky",
          content:
            "Ringkasan Materi Inti\n1. Penjelasan singkat dengan bahasamu sendiri\n2. Hubungan antar konsep dari pertemuan sebelumnya\n3. Poin penting yang ditekankan dosen\n\n(Gunakan Stabilo [M] untuk menandai bagian krusial)",
          color: "sky",
          width: 368,
          height: 256,
        },
      },
      {
        id: questionId,
        type: "sticky",
        posX: originX,
        posY: originY + 404,
        payload: {
          kind: "sticky",
          content:
            "Pertanyaan & Bagian Sulit\n• Konsep yang belum paham:\n• Bahan tanya saat diskusi / praktikum:",
          color: "amber",
          width: 248,
          height: 204,
        },
      },
      {
        id: exampleId,
        type: "sticky",
        posX: originX + 324,
        posY: originY + 404,
        payload: {
          kind: "sticky",
          content:
            "Contoh Soal / Studi Kasus\n• Input & langkah penyelesaian singkat:\n• Kesimpulan utama bab ini (1–2 kalimat):",
          color: "emerald",
          width: 368,
          height: 204,
        },
      },
      {
        type: "connector",
        posX: originX + 250,
        posY: originY + 208,
        payload: {
          kind: "connector",
          fromElementId: keywordId,
          toElementId: summaryId,
          label: "dijelaskan",
          color: "#4f46e5",
        },
      },
      {
        type: "connector",
        posX: originX + 500,
        posY: originY + 320,
        payload: {
          kind: "connector",
          fromElementId: summaryId,
          toElementId: exampleId,
          label: "penerapan",
          color: "#059669",
        },
      },
    ];
  }

  if (template === "mindmap") {
    const centerX = originX + 320;
    const centerY = originY + 170;

    const rootId = crypto.randomUUID();
    const topLeftId = crypto.randomUUID();
    const topRightId = crypto.randomUUID();
    const bottomLeftId = crypto.randomUUID();
    const bottomRightId = crypto.randomUUID();

    return [
      {
        id: rootId,
        type: "sticky",
        posX: centerX,
        posY: centerY,
        payload: {
          kind: "sticky",
          content:
            "TOPIK UTAMA\n\nTulis tema besar bab kuliah, proyek, atau ide utama di sini",
          color: "indigo",
          width: 252,
          height: 168,
        },
      },
      {
        id: topLeftId,
        type: "sticky",
        posX: originX,
        posY: originY,
        payload: {
          kind: "sticky",
          content:
            "1. Definisi & Dasar Teori\n• Pengertian inti\n• Istilah penting\n• Latar belakang masalah",
          color: "sky",
          width: 236,
          height: 172,
        },
      },
      {
        id: topRightId,
        type: "sticky",
        posX: originX + 656,
        posY: originY,
        payload: {
          kind: "sticky",
          content:
            "2. Arsitektur & Cara Kerja\n• Komponen penyusun\n• Alur input → proses → output\n• Diagram singkat",
          color: "emerald",
          width: 236,
          height: 172,
        },
      },
      {
        id: bottomLeftId,
        type: "sticky",
        posX: originX,
        posY: originY + 340,
        payload: {
          kind: "sticky",
          content:
            "3. Contoh & Studi Kasus\n• Implementasi nyata\n• Perbandingan metode\n• Referensi halaman PDF",
          color: "amber",
          width: 236,
          height: 172,
        },
      },
      {
        id: bottomRightId,
        type: "sticky",
        posX: originX + 656,
        posY: originY + 340,
        payload: {
          kind: "sticky",
          content:
            "4. Evaluasi & Tantangan\n• Kelebihan utama\n• Keterbatasan / risiko\n• Ide pengembangan",
          color: "rose",
          width: 236,
          height: 172,
        },
      },
      {
        type: "connector",
        posX: centerX,
        posY: centerY,
        payload: {
          kind: "connector",
          fromElementId: rootId,
          toElementId: topLeftId,
          label: "konsep",
          color: "#4f46e5",
        },
      },
      {
        type: "connector",
        posX: centerX + 252,
        posY: centerY,
        payload: {
          kind: "connector",
          fromElementId: rootId,
          toElementId: topRightId,
          label: "mekanisme",
          color: "#059669",
        },
      },
      {
        type: "connector",
        posX: centerX,
        posY: centerY + 168,
        payload: {
          kind: "connector",
          fromElementId: rootId,
          toElementId: bottomLeftId,
          label: "penerapan",
          color: "#d97706",
        },
      },
      {
        type: "connector",
        posX: centerX + 252,
        posY: centerY + 168,
        payload: {
          kind: "connector",
          fromElementId: rootId,
          toElementId: bottomRightId,
          label: "analisis",
          color: "#dc2626",
        },
      },
    ];
  }

  if (template === "exam_prep") {
    const masteredId = crypto.randomUUID();
    const reviewId = crypto.randomUUID();
    const practiceId = crypto.randomUUID();
    const planId = crypto.randomUUID();

    return [
      {
        type: "text",
        posX: originX,
        posY: originY,
        payload: {
          kind: "text",
          content: "Papan Persiapan UTS / UAS",
          fontSize: 28,
          color: "#18181b",
        },
      },
      {
        type: "text",
        posX: originX,
        posY: originY + 42,
        payload: {
          kind: "text",
          content:
            "Pindahkan topik yang sudah dikuasai ke kolom hijau. Blok sticky note → klik Jadikan Task AI untuk jadwal belajar.",
          fontSize: 15,
          color: "#4f46e5",
        },
      },
      {
        type: "text",
        posX: originX,
        posY: originY + 104,
        payload: {
          kind: "text",
          content: "Sudah Paham",
          fontSize: 20,
          color: "#059669",
        },
      },
      {
        type: "text",
        posX: originX + 296,
        posY: originY + 104,
        payload: {
          kind: "text",
          content: "Perlu Diulang",
          fontSize: 20,
          color: "#d97706",
        },
      },
      {
        type: "text",
        posX: originX + 592,
        posY: originY + 104,
        payload: {
          kind: "text",
          content: "Latihan & Kisi-Kisi",
          fontSize: 20,
          color: "#dc2626",
        },
      },
      {
        id: masteredId,
        type: "sticky",
        posX: originX,
        posY: originY + 150,
        payload: {
          kind: "sticky",
          content:
            "Materi Aman\n• Bab 1 — Pengantar & konsep dasar\n• Bab 2 — Ringkasan siap review cepat H-1",
          color: "emerald",
          width: 264,
          height: 204,
        },
      },
      {
        id: reviewId,
        type: "sticky",
        posX: originX + 296,
        posY: originY + 150,
        payload: {
          kind: "sticky",
          content:
            "Prioritas Belajar\n• Topik / rumus yang masih sering keliru\n• Catat nomor halaman slide PDF terkait",
          color: "amber",
          width: 264,
          height: 204,
        },
      },
      {
        id: practiceId,
        type: "sticky",
        posX: originX + 592,
        posY: originY + 150,
        payload: {
          kind: "sticky",
          content:
            "Bank Soal & Kuis\n• Drop PDF latihan soal tahun lalu\n• Kerjakan minimal 3 soal essay/hitungan",
          color: "rose",
          width: 264,
          height: 204,
        },
      },
      {
        id: planId,
        type: "sticky",
        posX: originX + 296,
        posY: originY + 412,
        payload: {
          kind: "sticky",
          content:
            "Target Sprint H-3 Ujian\n• H-3: Bereskan kolom Perlu Diulang\n• H-2: Simulasi soal pakai timer\n• H-1: Review ringan & istirahat cukup",
          color: "indigo",
          width: 280,
          height: 224,
        },
      },
      {
        type: "connector",
        posX: originX + 426,
        posY: originY + 338,
        payload: {
          kind: "connector",
          fromElementId: reviewId,
          toElementId: planId,
          label: "jadwalkan",
          color: "#4f46e5",
        },
      },
      {
        type: "connector",
        posX: originX + 600,
        posY: originY + 338,
        payload: {
          kind: "connector",
          fromElementId: practiceId,
          toElementId: planId,
          label: "latihan",
          color: "#dc2626",
        },
      },
    ];
  }

  if (template === "flowchart") {
    const startId = crypto.randomUUID();
    const processId = crypto.randomUUID();
    const decisionId = crypto.randomUUID();
    const yesId = crypto.randomUUID();
    const noId = crypto.randomUUID();

    return [
      {
        type: "text",
        posX: originX,
        posY: originY,
        payload: {
          kind: "text",
          content: "Flowchart & Alur Sistem",
          fontSize: 28,
          color: "#18181b",
        },
      },
      {
        id: startId,
        type: "sticky",
        posX: originX,
        posY: originY + 132,
        payload: {
          kind: "sticky",
          content:
            "1. Input / Pemicu\n• Aktor & data awal yang masuk\n• Syarat pra-kondisi sistem",
          color: "sky",
          width: 224,
          height: 176,
        },
      },
      {
        id: processId,
        type: "sticky",
        posX: originX + 300,
        posY: originY + 132,
        payload: {
          kind: "sticky",
          content:
            "2. Proses Utama\n• Validasi input & logika inti\n• Pengolahan data / query",
          color: "indigo",
          width: 236,
          height: 176,
        },
      },
      {
        id: decisionId,
        type: "sticky",
        posX: originX + 612,
        posY: originY + 132,
        payload: {
          kind: "sticky",
          content:
            "3. Kondisi / Evaluasi\n• Apakah kriteria terpenuhi?\n• Cek validasi & batas nilai",
          color: "amber",
          width: 228,
          height: 176,
        },
      },
      {
        id: yesId,
        type: "sticky",
        posX: originX + 916,
        posY: originY + 52,
        payload: {
          kind: "sticky",
          content:
            "Output Berhasil\n• Simpan hasil ke database\n• Tampilkan status selesai",
          color: "emerald",
          width: 228,
          height: 164,
        },
      },
      {
        id: noId,
        type: "sticky",
        posX: originX + 916,
        posY: originY + 252,
        payload: {
          kind: "sticky",
          content:
            "Penanganan Gagal\n• Tampilkan pesan koreksi\n• Kembali ke langkah input",
          color: "rose",
          width: 228,
          height: 164,
        },
      },
      {
        type: "connector",
        posX: originX + 240,
        posY: originY + 220,
        payload: {
          kind: "connector",
          fromElementId: startId,
          toElementId: processId,
          label: "kirim",
          color: "#4f46e5",
        },
      },
      {
        type: "connector",
        posX: originX + 552,
        posY: originY + 220,
        payload: {
          kind: "connector",
          fromElementId: processId,
          toElementId: decisionId,
          label: "cek",
          color: "#4f46e5",
        },
      },
      {
        type: "connector",
        posX: originX + 860,
        posY: originY + 152,
        payload: {
          kind: "connector",
          fromElementId: decisionId,
          toElementId: yesId,
          label: "Ya",
          color: "#059669",
        },
      },
      {
        type: "connector",
        posX: originX + 860,
        posY: originY + 288,
        payload: {
          kind: "connector",
          fromElementId: decisionId,
          toElementId: noId,
          label: "Tidak",
          color: "#dc2626",
        },
      },
    ];
  }

  if (template === "project_roadmap") {
    const bgId = crypto.randomUUID();
    const goalId = crypto.randomUUID();
    const methodId = crypto.randomUUID();
    const milestoneId = crypto.randomUUID();

    return [
      {
        type: "text",
        posX: originX,
        posY: originY,
        payload: {
          kind: "text",
          content: "Rencana Proyek & Skripsi",
          fontSize: 28,
          color: "#18181b",
        },
      },
      {
        id: bgId,
        type: "sticky",
        posX: originX,
        posY: originY + 84,
        payload: {
          kind: "sticky",
          content:
            "1. Latar Belakang & Masalah\n• Fakta lapangan / fenomena\n• Gap dari solusi yang ada\n• Alasan topik penting diteliti",
          color: "amber",
          width: 256,
          height: 204,
        },
      },
      {
        id: goalId,
        type: "sticky",
        posX: originX + 324,
        posY: originY + 84,
        payload: {
          kind: "sticky",
          content:
            "2. Rumusan & Tujuan\n• Pertanyaan penelitian utama\n• Batasan ruang lingkup\n• Target luaran terukur",
          color: "sky",
          width: 256,
          height: 204,
        },
      },
      {
        id: methodId,
        type: "sticky",
        posX: originX + 648,
        posY: originY + 84,
        payload: {
          kind: "sticky",
          content:
            "3. Metodologi & Arsitektur\n• Sumber data / studi pustaka\n• Metode / stack teknologi\n• Cara evaluasi hasil",
          color: "indigo",
          width: 256,
          height: 204,
        },
      },
      {
        id: milestoneId,
        type: "sticky",
        posX: originX + 164,
        posY: originY + 356,
        payload: {
          kind: "sticky",
          content:
            "4. Timeline Milestone\n• Minggu 1–2: Proposal & Studi Literatur\n• Minggu 3–5: Eksperimen / Implementasi\n• Minggu 6: Pengujian, Revisi, & Sidang",
          color: "emerald",
          width: 576,
          height: 176,
        },
      },
      {
        type: "connector",
        posX: originX + 272,
        posY: originY + 186,
        payload: {
          kind: "connector",
          fromElementId: bgId,
          toElementId: goalId,
          color: "#4f46e5",
        },
      },
      {
        type: "connector",
        posX: originX + 596,
        posY: originY + 186,
        payload: {
          kind: "connector",
          fromElementId: goalId,
          toElementId: methodId,
          color: "#4f46e5",
        },
      },
      {
        type: "connector",
        posX: originX + 648,
        posY: originY + 320,
        payload: {
          kind: "connector",
          fromElementId: methodId,
          toElementId: milestoneId,
          label: "eksekusi",
          color: "#059669",
        },
      },
    ];
  }

  if (template === "swot_matrix") {
    return [
      {
        type: "text",
        posX: originX,
        posY: originY,
        payload: {
          kind: "text",
          content: "Analisis SWOT",
          fontSize: 28,
          color: "#18181b",
        },
      },
      {
        type: "sticky",
        posX: originX,
        posY: originY + 84,
        payload: {
          kind: "sticky",
          content:
            "Strengths (Kekuatan)\n• Keunggulan internal utama\n• Sumber daya / keahlian tim\n• Faktor pembeda positif",
          color: "emerald",
          width: 312,
          height: 212,
        },
      },
      {
        type: "sticky",
        posX: originX + 344,
        posY: originY + 84,
        payload: {
          kind: "sticky",
          content:
            "Weaknesses (Kelemahan)\n• Keterbatasan internal saat ini\n• Proses yang belum efisien\n• Area yang perlu perbaikan",
          color: "rose",
          width: 312,
          height: 212,
        },
      },
      {
        type: "sticky",
        posX: originX,
        posY: originY + 324,
        payload: {
          kind: "sticky",
          content:
            "Opportunities (Peluang)\n• Tren pasar / kebutuhan baru\n• Peluang kolaborasi eksternal\n• Teknologi pendukung",
          color: "sky",
          width: 312,
          height: 212,
        },
      },
      {
        type: "sticky",
        posX: originX + 344,
        posY: originY + 324,
        payload: {
          kind: "sticky",
          content:
            "Threats (Ancaman)\n• Kompetitor / alternatif lain\n• Risiko regulasi atau biaya\n• Hambatan adopsi pengguna",
          color: "amber",
          width: 312,
          height: 212,
        },
      },
    ];
  }

  if (template === "presentation_outline") {
    const hookId = crypto.randomUUID();
    const problemId = crypto.randomUUID();
    const solutionId = crypto.randomUUID();
    const demoId = crypto.randomUUID();
    const closingId = crypto.randomUUID();

    return [
      {
        type: "text",
        posX: originX,
        posY: originY,
        payload: {
          kind: "text",
          content: "Outline Alur Presentasi",
          fontSize: 28,
          color: "#18181b",
        },
      },
      {
        id: hookId,
        type: "sticky",
        posX: originX,
        posY: originY + 84,
        payload: {
          kind: "sticky",
          content:
            "Slide 1 · Pembuka & Hook\n• Judul, nama kelompok\n• 1 fakta / cerita pembuka singkat",
          color: "indigo",
          width: 232,
          height: 184,
        },
      },
      {
        id: problemId,
        type: "sticky",
        posX: originX + 292,
        posY: originY + 84,
        payload: {
          kind: "sticky",
          content:
            "Slide 2 · Masalah Utama\n• Siapa yang terdampak?\n• Data / bukti masalah nyata",
          color: "rose",
          width: 232,
          height: 184,
        },
      },
      {
        id: solutionId,
        type: "sticky",
        posX: originX + 584,
        posY: originY + 84,
        payload: {
          kind: "sticky",
          content:
            "Slide 3 · Solusi & Alur\n• Ide inti & arsitektur\n• 3 keunggulan paling relevan",
          color: "sky",
          width: 232,
          height: 184,
        },
      },
      {
        id: demoId,
        type: "sticky",
        posX: originX + 146,
        posY: originY + 332,
        payload: {
          kind: "sticky",
          content:
            "Slide 4 · Demo & Hasil\n• Skenario demo langsung\n• Hasil uji / studi kasus",
          color: "emerald",
          width: 244,
          height: 184,
        },
      },
      {
        id: closingId,
        type: "sticky",
        posX: originX + 462,
        posY: originY + 332,
        payload: {
          kind: "sticky",
          content:
            "Slide 5 · Kesimpulan & Q&A\n• Ringkasan dampak utama\n• Antisipasi pertanyaan dosen/juri",
          color: "amber",
          width: 244,
          height: 184,
        },
      },
      {
        type: "connector",
        posX: originX + 250,
        posY: originY + 176,
        payload: {
          kind: "connector",
          fromElementId: hookId,
          toElementId: problemId,
          color: "#4f46e5",
        },
      },
      {
        type: "connector",
        posX: originX + 542,
        posY: originY + 176,
        payload: {
          kind: "connector",
          fromElementId: problemId,
          toElementId: solutionId,
          color: "#4f46e5",
        },
      },
      {
        type: "connector",
        posX: originX + 440,
        posY: originY + 296,
        payload: {
          kind: "connector",
          fromElementId: solutionId,
          toElementId: demoId,
          color: "#059669",
        },
      },
      {
        type: "connector",
        posX: originX + 422,
        posY: originY + 424,
        payload: {
          kind: "connector",
          fromElementId: demoId,
          toElementId: closingId,
          color: "#d97706",
        },
      },
    ];
  }

  return [];
}
