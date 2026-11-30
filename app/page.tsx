import {
  ArrowRight,
  Columns3,
  FileUp,
  Layers,
  Users,
  Wand2,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { CanvasPreview } from "@/components/landing/CanvasPreview";
import { TryDemoButton } from "@/components/landing/TryDemoButton";
import { BrandMark } from "@/components/ui/BrandMark";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { getServerLocale } from "@/lib/i18n/server";
import { createTranslator, type Locale } from "@/lib/i18n/types";
import { getCurrentUser } from "@/modules/auth/auth.service";

function getCoreCapabilities(locale: Locale) {
  const t = createTranslator(locale);
  return [
    {
      code: "Infinite Canvas",
      title: t(
        "Visual whiteboard crafted like a study notebook",
        "Papan tulis visual bergaya buku kuliah",
      ),
      description: t(
        "Pan and zoom freely across engineering grid, ruled notebook, or plain paper. Sketch freely with pen, highlighter, sticky notes, labeled arrows, and 9 ready-to-use study templates.",
        "Pan dan zoom bebas di atas kertas kotak, garis buku, atau polos. Lengkapi catatan dengan coretan tangan, stabilo, sticky note, panah berlabel, dan 9 template belajar siap pakai.",
      ),
      icon: Layers,
    },
    {
      code: "Karsa AI",
      title: t(
        "Turn PDFs, notes, and prompts into structured action plans",
        "Ubah PDF, catatan, dan instruksi jadi rencana kerja",
      ),
      description: t(
        "Drop lecture slides or assignment briefs, then ask Karsa AI to build linked mindmaps, summarize your canvas, or break down instructions into Actionable Task Cards with checklists.",
        "Drop materi atau soal kuliah, lalu minta Karsa AI menyusun mindmap berpanah, merangkum isi papan, atau memecah instruksi menjadi kartu tugas terstruktur lengkap dengan checklist.",
      ),
      icon: Wand2,
    },
    {
      code: "Canvas & Board",
      title: t(
        "Two-way sync between Infinite Canvas and Kanban Board",
        "Sinkron dua arah antara Kanvas dan papan Kanban",
      ),
      description: t(
        "Switch seamlessly between a freeform visual board and a 3-column Kanban view (To Do, In Progress, Done) with deadlines, team assignees, and PNG, PDF, or Markdown export.",
        "Beralih instan antara papan visual bebas dan tampilan Board 3 kolom (To Do, Proses, Selesai) dengan tenggat waktu, pembagian anggota, serta ekspor PNG, PDF, dan Markdown.",
      ),
      icon: Columns3,
    },
    {
      code: "Collaboration",
      title: t(
        "Real-time group study with full access control",
        "Kerja kelompok real-time dengan kontrol akses penuh",
      ),
      description: t(
        "Watch live cursors, card drags, and ink strokes stream instantly without refreshing. Invite teammates by email or Share Link with granular Editor and View-Only roles.",
        "Lihat live cursor, pergerakan kartu, dan coretan teman secara langsung tanpa refresh. Undang lewat email atau Share Link dengan pengaturan peran Editor dan Hanya Lihat.",
      ),
      icon: Users,
    },
  ] as const;
}

function getWorkflowSteps(locale: Locale) {
  const t = createTranslator(locale);
  return [
    {
      number: "01",
      title: t(
        "Start from a study template or drop PDF materials",
        "Mulai dari template atau drop materi PDF",
      ),
      description: t(
        "Pick from 9 academic templates (Mindmap, Cornell Notes, Flowchart, SWOT) or drop PDF/text lecture slides and assignments straight onto your workspace.",
        "Pilih salah satu dari 9 template kuliah (Mindmap, Cornell Notes, Flowchart, SWOT) atau jatuhkan file PDF/teks materi dan soal langsung ke ruang kerja.",
      ),
    },
    {
      number: "02",
      title: t(
        "Organize notes & break down tasks with Karsa AI",
        "Susun catatan & pecah tugas bersama Karsa AI",
      ),
      description: t(
        "Map connected concepts with labeled arrows, turn briefs into Actionable Task Cards with subtasks and deadlines, and track progress across Canvas and Board views.",
        "Bangun peta konsep berpanah, ubah soal menjadi Actionable Task Card berisi sub-task dan tenggat waktu, lalu pantau progresnya di tampilan Kanvas maupun Board.",
      ),
    },
    {
      number: "03",
      title: t(
        "Collaborate live & export team deliverables",
        "Kolaborasi live & ekspor hasil diskusi tim",
      ),
      description: t(
        "Share via email or Share Link, sketch and move plans together in real time, then export the finished work as 2x PNG images, print-ready PDF, or Markdown.",
        "Bagikan lewat email atau Share Link, coret dan geser rencana kerja bersama secara real-time, lalu ekspor hasil akhir ke gambar PNG, PDF siap cetak, atau Markdown.",
      ),
    },
  ] as const;
}

function GuestNavActions({ locale }: { locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <div className="flex items-center gap-2">
      <LanguageSwitcher compact />
      <Link
        href="/login"
        className="inline-flex h-9 items-center rounded-lg px-3 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900 sm:px-3.5"
      >
        {t("Sign in", "Masuk")}
      </Link>
      <Link
        href="/register"
        className="inline-flex h-9 items-center rounded-lg bg-indigo-600 px-3 text-sm font-medium text-white transition-colors hover:bg-indigo-700 sm:px-3.5"
      >
        {t("Sign up", "Daftar")}
      </Link>
    </div>
  );
}

async function AdaptiveNavActions({ locale }: { locale: Locale }) {
  const user = await getCurrentUser();
  const t = createTranslator(locale);

  if (!user) {
    return <GuestNavActions locale={locale} />;
  }

  return (
    <div className="flex items-center gap-2.5 sm:gap-3">
      <LanguageSwitcher compact />
      <span className="hidden max-w-[140px] truncate text-xs text-zinc-500 sm:inline">
        {user.name}
      </span>
      <Link
        href="/dashboard"
        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
      >
        <span>{t("Open Dashboard", "Buka Dashboard")}</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

function HomePageView({
  locale,
  isStaticShell = false,
}: {
  locale: Locale;
  isStaticShell?: boolean;
}) {
  const t = createTranslator(locale);
  const coreCapabilities = getCoreCapabilities(locale);
  const workflowSteps = getWorkflowSteps(locale);

  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-white text-zinc-900">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600/30 focus-visible:ring-offset-2"
          >
            <BrandMark />
          </Link>

          <nav
            aria-label={t("Main navigation", "Navigasi utama")}
            className="hidden items-center gap-7 text-sm text-zinc-600 md:flex"
          >
            <a
              href="#fitur"
              className="transition-colors hover:text-zinc-900"
            >
              {t("Features", "Fitur")}
            </a>
            <a
              href="#alur-kerja"
              className="transition-colors hover:text-zinc-900"
            >
              {t("How it works", "Cara Kerja")}
            </a>
          </nav>

          {isStaticShell ? (
            <GuestNavActions locale={locale} />
          ) : (
            <Suspense fallback={<GuestNavActions locale={locale} />}>
              <AdaptiveNavActions locale={locale} />
            </Suspense>
          )}
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="mx-auto w-full max-w-6xl px-4 pt-28 pb-36 sm:px-6 sm:pt-44 sm:pb-52">
          <div className="animate-fade-up mx-auto max-w-3xl text-center">
            <h1 className="text-balance text-3xl font-semibold tracking-tight text-zinc-900 sm:text-5xl sm:leading-[1.1]">
              {t(
                "One infinite study canvas for notes, tasks, and student teamwork.",
                "Satu kanvas belajar untuk tugas, catatan, dan kerja kelompok mahasiswa.",
              )}
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-pretty text-base leading-relaxed text-zinc-600 sm:text-lg">
              {t(
                "Unite a visual whiteboard, Kanban task board, course documents, and Karsa AI in one real-time workspace — finish group projects without switching apps.",
                "Menyatukan papan tulis visual, papan tugas Kanban, dokumen kuliah, dan Karsa AI dalam satu ruang kerja real-time — supaya tugas kelompok selesai tanpa pindah-pindah aplikasi.",
              )}
            </p>

            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <TryDemoButton
                label={t("Try Demo Mode", "Coba Mode Demo")}
                size="lg"
                className="w-full px-6 sm:w-auto"
              />
              <Link
                href="/register"
                className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-zinc-200 bg-white px-6 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-50 sm:w-auto"
              >
                {t("Create Free Account", "Buat Akun Gratis")}
              </Link>
            </div>
          </div>

          {/* Product Preview */}
          <div className="animate-fade-up-delay mt-28 sm:mt-36">
            <CanvasPreview locale={locale} />
          </div>
        </section>

        {/* Core Capabilities (Cardless Hairline Grid) */}
        <section
          id="fitur"
          className="border-t border-zinc-200/80 bg-zinc-50/50 py-40 sm:py-56"
        >
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
            <div className="max-w-xl">
              <h2 className="text-balance text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
                {t(
                  "Built for the rhythm of university coursework and group projects.",
                  "Dirancang khusus untuk ritme kuliah dan tugas kelompok.",
                )}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-zinc-600 sm:text-base">
                {t(
                  "Combines the spatial freedom of a digital whiteboard with structured task management in a calm, distraction-free interface.",
                  "Menggabungkan kebebasan visual papan tulis digital dengan kerapian kartu tugas terstruktur, tanpa antarmuka yang penuh gangguan.",
                )}
              </p>
            </div>

            <div className="mt-24 grid grid-cols-1 gap-x-16 gap-y-16 border-t border-zinc-200/80 pt-20 md:grid-cols-2">
              {coreCapabilities.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.code} className="flex items-start gap-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-200 bg-white text-zinc-700">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="space-y-2">
                      <h3 className="text-base font-semibold text-zinc-900">
                        {item.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-zinc-600">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3-Step Workflow Section */}
        <section
          id="alur-kerja"
          className="border-t border-zinc-200/80 py-40 sm:py-56"
        >
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="max-w-xl">
                <h2 className="text-balance text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
                  {t(
                    "From lecture slides and study sessions to an organized workspace in seconds.",
                    "Dari slide kuliah dan diskusi kelompok ke papan kerja yang rapi dalam hitungan detik.",
                  )}
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500">
                <FileUp className="h-3.5 w-3.5 text-zinc-400" />
                <span>
                  {t(
                    "Always grounded in your workspace documents",
                    "Referensi selalu berdasar dokumen di ruang kerjamu",
                  )}
                </span>
              </span>
            </div>

            <div className="mt-24 grid grid-cols-1 gap-14 md:grid-cols-3">
              {workflowSteps.map((step) => (
                <div
                  key={step.number}
                  className="border-t border-zinc-200 pt-8"
                >
                  <span className="text-xs font-semibold tabular-nums text-indigo-600">
                    {step.number}
                  </span>
                  <h3 className="mt-3 text-base font-semibold text-zinc-900">
                    {step.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-zinc-600">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="border-t border-zinc-200/80 bg-zinc-50/70 py-36 sm:py-48">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="text-balance text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl">
                {t(
                  "Ready to organize your coursework and group projects?",
                  "Siap merapikan tugas kuliah dan diskusi kelompokmu?",
                )}
              </h2>
              <p className="mt-1.5 text-sm text-zinc-600">
                {t(
                  "Jump right in with Demo Mode without signing up, or create an account to save all your study canvases.",
                  "Langsung masuk lewat Mode Demo tanpa registrasi, atau buat akun untuk menyimpan semua kanvas belajarmu.",
                )}
              </p>
            </div>
            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
              <TryDemoButton
                label={t("Open SpaceKarsa", "Buka SpaceKarsa")}
                size="md"
                className="w-full px-5 sm:w-auto"
              />
              <Link
                href="/register"
                className="inline-flex h-10 w-full items-center justify-center rounded-xl border border-zinc-200 bg-white px-5 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-50 sm:w-auto"
              >
                {t("Sign up", "Daftar Akun")}
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-zinc-200/80 bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-4 px-4 py-12 sm:flex-row sm:items-center sm:px-6">
          <BrandMark size="sm" />
          <p className="text-xs text-zinc-500">
            {t(
              "SpaceKarsa · STACK 2026 GDGoC ITB — Team polindra goes to itb",
              "SpaceKarsa · STACK 2026 GDGoC ITB — Tim polindra goes to itb",
            )}
          </p>
        </div>
      </footer>
    </div>
  );
}

async function LocalizedHomePage() {
  const locale = await getServerLocale();
  return <HomePageView locale={locale} />;
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomePageView locale="en" isStaticShell />}>
      <LocalizedHomePage />
    </Suspense>
  );
}
