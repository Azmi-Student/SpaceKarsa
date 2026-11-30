import type { TaskStatus } from "@/generated/prisma/client";
import type { Locale } from "@/lib/i18n/types";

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

const BOARD_TEMPLATE_LIST_EN: BoardTemplateMeta[] = [
  {
    id: "group_assignment",
    title: "Group Assignment & Paper",
    description: "Brief research, report/slide drafting, through final review.",
    cardCount: 3,
    cards: [
      {
        title: "Research & Understand the Brief",
        courseTag: "Group Assignment",
        status: "in_progress",
        subtasks: [
          "Review grading rubric and lecturer submission format",
          "Gather at least 3 primary academic references",
          "Divide sections and responsibilities among members",
        ],
      },
      {
        title: "Draft Content & Presentation Slides",
        courseTag: "Group Assignment",
        status: "todo",
        subtasks: [
          "Write core analysis and case study sections",
          "Create visual summary slides for presentation",
          "Merge and align contributions from all members",
        ],
      },
      {
        title: "Final Review & Submission",
        courseTag: "Group Assignment",
        status: "todo",
        subtasks: [
          "Proofread typos, citations, and rubric alignment",
          "Rehearse a concise 3–5 minute presentation",
          "Upload the final file before the LMS deadline",
        ],
      },
    ],
  },
  {
    id: "project_sprint",
    title: "Project Sprint & Hackathon",
    description: "Architecture, core feature build, QA, and demo pitch.",
    cardCount: 3,
    cards: [
      {
        title: "System Flow & Architecture",
        courseTag: "Project",
        status: "in_progress",
        subtasks: [
          "Align on MVP scope and top-priority features",
          "Define data schema and frontend/backend ownership",
          "Set up repository and local team environment",
        ],
      },
      {
        title: "Core Feature Implementation",
        courseTag: "Project",
        status: "todo",
        subtasks: [
          "Build the primary end-to-end user flow first",
          "Integrate API endpoints and input validation",
          "Polish responsive layouts across desktop and mobile",
        ],
      },
      {
        title: "QA Testing & Demo Prep",
        courseTag: "Project",
        status: "todo",
        subtasks: [
          "Test critical user journeys and fix blocking bugs",
          "Prepare clean sample data for the live demo",
          "Finalize pitch deck and judge presentation flow",
        ],
      },
    ],
  },
  {
    id: "exam_study",
    title: "Midterm / Final Exam Prep",
    description: "Summarize key concepts, drill past papers, and eve review.",
    cardCount: 3,
    cards: [
      {
        title: "Summarize Notes & Key Formulas",
        courseTag: "Exam",
        status: "in_progress",
        subtasks: [
          "List every chapter covered in the exam syllabus",
          "Highlight tricky concepts or formulas to revisit",
          "Create a 1-page cheat sheet per major chapter",
        ],
      },
      {
        title: "Past Papers & Timed Practice",
        courseTag: "Exam",
        status: "todo",
        subtasks: [
          "Solve at least 3 past exam papers or quizzes",
          "Review mistakes and step-by-step derivations",
          "Run a timed mock test under exam conditions",
        ],
      },
      {
        title: "Final Eve Quick Review",
        courseTag: "Exam",
        status: "todo",
        subtasks: [
          "Re-read highlighted notes and core summaries",
          "Pack exam essentials (ID card, pens, calculator)",
          "Get enough rest before exam day",
        ],
      },
    ],
  },
  {
    id: "thesis_milestone",
    title: "Thesis & Research Milestones",
    description: "Proposal, experiments/data analysis, revisions, and defense.",
    cardCount: 3,
    cards: [
      {
        title: "Proposal & Literature Review",
        courseTag: "Thesis",
        status: "in_progress",
        subtasks: [
          "Finalize problem statement, scope, and objectives",
          "Compare and synthesize related papers & journals",
          "Consult advisor and incorporate initial feedback",
        ],
      },
      {
        title: "Experiments & Data Analysis",
        courseTag: "Thesis",
        status: "todo",
        subtasks: [
          "Prepare dataset or evaluation instruments",
          "Run core implementation or primary data collection",
          "Document test results in clear tables and charts",
        ],
      },
      {
        title: "Manuscript Polish & Defense",
        courseTag: "Thesis",
        status: "todo",
        subtasks: [
          "Write conclusions, future work, and verify formatting",
          "Build defense deck and anticipated Q&A list",
          "Submit administrative forms for defense scheduling",
        ],
      },
    ],
  },
];

const BOARD_TEMPLATE_LIST_ID: BoardTemplateMeta[] = [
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

export const BOARD_TEMPLATE_LIST: BoardTemplateMeta[] = BOARD_TEMPLATE_LIST_EN;

export function getBoardTemplateList(
  locale: Locale = "en",
): BoardTemplateMeta[] {
  return locale === "id" ? BOARD_TEMPLATE_LIST_ID : BOARD_TEMPLATE_LIST_EN;
}

export function getBoardTemplateById(
  id: BoardTemplateId,
  locale: Locale = "en",
): BoardTemplateMeta | undefined {
  return getBoardTemplateList(locale).find((item) => item.id === id);
}
