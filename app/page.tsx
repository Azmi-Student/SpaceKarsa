import {
  ArrowRight,
  CheckSquare,
  FileUp,
  Layers,
  Mic,
  Users,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { CanvasPreview } from "@/components/landing/CanvasPreview";
import { TryDemoButton } from "@/components/landing/TryDemoButton";
import { BrandMark } from "@/components/ui/BrandMark";
import { getCurrentUser } from "@/modules/auth/auth.service";

const CORE_CAPABILITIES = [
  {
    code: "Infinite Canvas",
    title: "Ruang kerja visual tanpa batas",
    description:
      "Pan dan zoom bebas dengan menu alat cardless rata kiri. Buat coretan tangan, catatan teks, dan sticky note secara responsif di laptop maupun ponsel.",
    icon: Layers,
  },
  {
    code: "Smart Input",
    title: "Tangkap tugas lewat suara, kamera, atau PDF",
    description:
      "Ucapkan perintah suara, potret catatan papan tulis atau buku teks langsung dari kamera HP, atau drop file PDF soal tanpa perlu mengetik ulang.",
    icon: Mic,
  },
  {
    code: "Task & Referensi",
    title: "Kartu tugas terstruktur dan rujukan halaman otomatis",
    description:
      "Teks hasil ekstraksi diubah menjadi Actionable Task Card lengkap dengan checklist sub-task, lalu ditautkan langsung ke halaman slide kuliah yang relevan di ruang kerjamu.",
    icon: CheckSquare,
  },
  {
    code: "Kolaborasi",
    title: "Kerja kelompok real-time lewat satu Share Link",
    description:
      "Undang teman sekelompok tanpa perlu konfigurasi rumit. Pantau kursor anggota, coret pembahasan soal, dan centang progres bersama dengan auto-save.",
    icon: Users,
  },
] as const;

const WORKFLOW_STEPS = [
  {
    number: "01",
    title: "Drop slide atau modul kuliah",
    description:
      "Jatuhkan file PDF materi ke kanvas agar SpaceKarsa mengindeks potongan teks per halaman sebagai referensi khusus ruang kerja tersebut.",
  },
  {
    number: "02",
    title: "Masukkan soal atau instruksi tugas",
    description:
      "Gunakan Voice Command, Camera Scan dari ponsel, atau drop dokumen soal untuk membentuk kartu tugas dengan sub-task dan tenggat waktu.",
  },
  {
    number: "03",
    title: "Diskusi dan selesaikan bersama tim",
    description:
      "Salin Share Link ke grup kelompok. Semua anggota langsung melihat kartu tugas, halaman materi terkait, dan progres checklist di satu papan.",
  },
] as const;

function GuestNavActions() {
  return (
    <div className="flex items-center gap-2">
      <Link
        href="/login"
        className="inline-flex h-9 items-center rounded-lg px-3.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
      >
        Masuk
      </Link>
      <Link
        href="/register"
        className="inline-flex h-9 items-center rounded-lg bg-indigo-600 px-3.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
      >
        Daftar
      </Link>
    </div>
  );
}

async function AdaptiveNavActions() {
  const user = await getCurrentUser();

  if (!user) {
    return <GuestNavActions />;
  }

  return (
    <div className="flex items-center gap-3">
      <span className="hidden max-w-[140px] truncate text-xs text-zinc-500 sm:inline">
        {user.name}
      </span>
      <Link
        href="/dashboard"
        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
      >
        <span>Buka Dashboard</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

export default function HomePage() {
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
            aria-label="Navigasi utama"
            className="hidden items-center gap-7 text-sm text-zinc-600 md:flex"
          >
            <a
              href="#fitur"
              className="transition-colors hover:text-zinc-900"
            >
              Fitur
            </a>
            <a
              href="#alur-kerja"
              className="transition-colors hover:text-zinc-900"
            >
              Cara Kerja
            </a>
          </nav>

          <Suspense fallback={<GuestNavActions />}>
            <AdaptiveNavActions />
          </Suspense>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="mx-auto w-full max-w-6xl px-4 pt-16 pb-24 sm:px-6 sm:pt-32 sm:pb-36">
          <div className="animate-fade-up mx-auto max-w-3xl text-center">
            <h1 className="text-balance text-3xl font-semibold tracking-tight text-zinc-900 sm:text-5xl sm:leading-[1.1]">
              Satu kanvas belajar untuk tugas, catatan, dan kerja kelompok
              mahasiswa.
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-pretty text-base leading-relaxed text-zinc-600 sm:text-lg">
              Berhenti berpindah antara daftar tugas, dokumen slide kuliah, dan
              coretan kertas. Ubah suara, foto soal, dan PDF menjadi kartu tugas
              terstruktur yang langsung terhubung ke halaman materi relevan.
            </p>

            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <TryDemoButton
                label="Coba Mode Demo"
                size="lg"
                className="w-full px-6 sm:w-auto"
              />
              <Link
                href="/register"
                className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-zinc-200 bg-white px-6 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-50 sm:w-auto"
              >
                Buat Akun Gratis
              </Link>
            </div>
          </div>

          {/* Product Preview */}
          <div className="animate-fade-up-delay mt-20 sm:mt-24">
            <CanvasPreview />
          </div>
        </section>

        {/* Core Capabilities (Cardless Hairline Grid) */}
        <section
          id="fitur"
          className="border-t border-zinc-200/80 bg-zinc-50/50 py-28 sm:py-36"
        >
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
            <div className="max-w-xl">
              <h2 className="text-balance text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
                Dirancang khusus untuk ritme kuliah dan tugas kelompok.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-zinc-600 sm:text-base">
                Menggabungkan kebebasan visual papan tulis digital dengan
                kerapian kartu tugas terstruktur, tanpa antarmuka yang penuh
                gangguan.
              </p>
            </div>

            <div className="mt-16 grid grid-cols-1 gap-x-14 gap-y-12 border-t border-zinc-200/80 pt-14 md:grid-cols-2">
              {CORE_CAPABILITIES.map((item) => {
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
          className="border-t border-zinc-200/80 py-28 sm:py-36"
        >
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="max-w-xl">
                <h2 className="text-balance text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
                  Dari foto soal dan slide PDF ke progres tugas dalam hitungan
                  detik.
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500">
                <FileUp className="h-3.5 w-3.5 text-zinc-400" />
                <span>Referensi selalu berdasar dokumen di ruang kerjamu</span>
              </span>
            </div>

            <div className="mt-16 grid grid-cols-1 gap-10 md:grid-cols-3">
              {WORKFLOW_STEPS.map((step) => (
                <div
                  key={step.number}
                  className="border-t border-zinc-200 pt-6"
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
        <section className="border-t border-zinc-200/80 bg-zinc-50/70 py-24 sm:py-28">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="text-balance text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl">
                Siap merapikan tugas kuliah dan diskusi kelompokmu?
              </h2>
              <p className="mt-1.5 text-sm text-zinc-600">
                Langsung masuk lewat Mode Demo tanpa registrasi, atau buat akun
                untuk menyimpan semua kanvas belajarmu.
              </p>
            </div>
            <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
              <TryDemoButton
                label="Buka SpaceKarsa"
                size="md"
                className="w-full px-5 sm:w-auto"
              />
              <Link
                href="/register"
                className="inline-flex h-10 w-full items-center justify-center rounded-xl border border-zinc-200 bg-white px-5 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-50 sm:w-auto"
              >
                Daftar Akun
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-zinc-200/80 bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 sm:flex-row sm:items-center sm:px-6">
          <BrandMark size="sm" />
          <p className="text-xs text-zinc-500">
            SpaceKarsa MVP v1.2 · STACK 2026 GDGoC ITB — Tim polindra goes to
            itb
          </p>
        </div>
      </footer>
    </div>
  );
}
