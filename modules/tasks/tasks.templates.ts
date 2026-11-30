import type { TaskStatus } from "@/generated/prisma/client";

export const BOARD_TEMPLATE_IDS = [
  "group_assignment",
  "project_sprint",
  "exam_study",
  "thesis_milestone",
] as const;

export type BoardTemplateId = (typeof BOARD_TEMPLATE_IDS)[number];

export interface BoardTemplateCardBlueprint {
  title: string;
  courseTag: string;
  status: TaskStatus;
  subtasks: string[];
}

export interface BoardTemplateMeta {
  id: BoardTemplateId;
  title: string;
  description: string;
  cardCount: number;
  cards: BoardTemplateCardBlueprint[];
}

export const BOARD_TEMPLATE_LIST: BoardTemplateMeta[] = [
  {
    id: "group_assignment",
    title: "Tugas Kelompok & Makalah",
    description: "Riset brief, penulisan laporan/slide, hingga review final.",
    cardCount: 3,
    cards: [
      {
        title: "Riset & Pahami Brief Soal",
        courseTag: "Tugas Kelompok",
        status: "in_progress",
        subtasks: [
          "Baca rubrik penilaian dan format pengumpulan dosen",
          "Kumpulkan minimal 3 referensi utama",
          "Bagi peran pengerjaan ke setiap anggota",
        ],
      },
      {
        title: "Penyusunan Isi & Slide",
        courseTag: "Tugas Kelompok",
        status: "todo",
        subtasks: [
          "Tulis draf bagian inti & studi kasus",
          "Susun ringkasan visual untuk slide presentasi",
          "Gabungkan hasil kerja seluruh anggota",
        ],
      },
      {
        title: "Review Akhir & Pengumpulan",
        courseTag: "Tugas Kelompok",
        status: "todo",
        subtasks: [
          "Cek typo, daftar pustaka, dan kesesuaian rubrik",
          "Latihan presentasi singkat 3–5 menit",
          "Unggah file final sebelum tenggat LMS",
        ],
      },
    ],
  },
  {
    id: "project_sprint",
    title: "Sprint Proyek & Hackathon",
    description: "Arsitektur, build fitur inti, lalu QA dan demo pitch.",
    cardCount: 3,
    cards: [
      {
        title: "Desain Alur & Arsitektur",
        courseTag: "Proyek",
        status: "in_progress",
        subtasks: [
          "Sepakati ruang lingkup MVP dan fitur prioritas",
          "Buat skema data & pembagian tugas frontend/backend",
          "Siapkan repositori dan setup lokal tim",
        ],
      },
      {
        title: "Implementasi Fitur Inti",
        courseTag: "Proyek",
        status: "todo",
        subtasks: [
          "Bangun alur utama end-to-end terlebih dahulu",
          "Integrasikan API dan validasi input",
          "Rapikan tampilan responsif desktop & mobile",
        ],
      },
      {
        title: "Testing & Persiapan Demo",
        courseTag: "Proyek",
        status: "todo",
        subtasks: [
          "Uji skenario utama & perbaiki bug kritis",
          "Siapkan data contoh untuk demo langsung",
          "Susun deck pitch dan alur presentasi juri",
        ],
      },
    ],
  },
  {
    id: "exam_study",
    title: "Persiapan UTS / UAS",
    description: "Rangkum konsep kunci, latihan bank soal, dan review H-1.",
    cardCount: 3,
    cards: [
      {
        title: "Rangkum Materi & Rumus Kunci",
        courseTag: "Ujian",
        status: "in_progress",
        subtasks: [
          "Daftar seluruh bab yang masuk kisi-kisi ujian",
          "Tandai konsep atau rumus yang masih sering keliru",
          "Buat ringkasan 1 halaman per bab utama",
        ],
      },
      {
        title: "Latihan Bank Soal & Simulasi",
        courseTag: "Ujian",
        status: "todo",
        subtasks: [
          "Kerjakan minimal 3 soal tahun lalu / kuis",
          "Evaluasi langkah jawaban yang masih salah",
          "Coba simulasi pengerjaan memakai batas waktu",
        ],
      },
      {
        title: "Review Cepat H-1",
        courseTag: "Ujian",
        status: "todo",
        subtasks: [
          "Baca ulang catatan stabilo dan ringkasan inti",
          "Siapkan perlengkapan ujian (kartu, alat tulis, kalkulator)",
          "Istirahat cukup sebelum hari ujian",
        ],
      },
    ],
  },
  {
    id: "thesis_milestone",
    title: "Milestone Skripsi & Laporan",
    description: "Proposal, eksperimen/data, hingga revisi dan sidang.",
    cardCount: 3,
    cards: [
      {
        title: "Proposal & Studi Literatur",
        courseTag: "Skripsi",
        status: "in_progress",
        subtasks: [
          "Finalkan rumusan masalah, batasan, dan tujuan",
          "Rangkum perbandingan jurnal/penelitian terdahulu",
          "Konsultasi dan revisi dengan dosen pembimbing",
        ],
      },
      {
        title: "Eksperimen & Analisis Data",
        courseTag: "Skripsi",
        status: "todo",
        subtasks: [
          "Siapkan dataset atau instrumen pengujian",
          "Jalankan implementasi / pengambilan data utama",
          "Dokumentasikan hasil uji ke tabel dan grafik",
        ],
      },
      {
        title: "Finalisasi Naskah & Sidang",
        courseTag: "Skripsi",
        status: "todo",
        subtasks: [
          "Tulis kesimpulan, saran, dan cek format penulisan",
          "Susun slide sidang & daftar antisipasi pertanyaan",
          "Kumpulkan berkas administrasi pendaftaran sidang",
        ],
      },
    ],
  },
];

export function getBoardTemplateById(
  id: BoardTemplateId,
): BoardTemplateMeta | undefined {
  return BOARD_TEMPLATE_LIST.find((item) => item.id === id);
}
