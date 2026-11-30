import {
  Check,
  Columns3,
  FileText,
  LayoutGrid,
  MousePointer2,
  PenTool,
  StickyNote,
  Type,
  Upload,
  Wand2,
} from "lucide-react";
import { createTranslator, type Locale } from "@/lib/i18n/types";
import { buildCanvasBackgroundStyle } from "@/modules/canvas/canvas.constants";

const TOOLBAR_ICONS = [
  { label: "Select", icon: MousePointer2, active: false },
  { label: "Draw", icon: PenTool, active: true },
  { label: "Text", icon: Type, active: false },
  { label: "Sticky Note", icon: StickyNote, active: false },
  { label: "Karsa AI", icon: Wand2, active: false },
  { label: "Upload PDF", icon: Upload, active: false },
];

export function CanvasPreview({ locale = "en" }: { locale?: Locale }) {
  const t = createTranslator(locale);

  return (
    <div
      aria-label={t(
        "SpaceKarsa Infinite Study Canvas preview",
        "Pratinjau antarmuka SpaceKarsa Infinite Study Canvas",
      )}
      className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-[0_20px_50px_-24px_rgba(24,24,27,0.16)]"
    >
      {/* Window Header Bar */}
      <div className="flex items-center justify-between border-b border-zinc-200/80 bg-white px-4 py-2.5">
        <span className="truncate text-xs font-semibold text-zinc-800">
          {t(
            "Database Systems Final Project — Group 3",
            "Tugas Besar Basis Data — Kelompok 3",
          )}
        </span>

        <div className="flex items-center gap-2">
          <div className="hidden items-center rounded-md border border-zinc-200 bg-zinc-50 p-0.5 text-[11px] font-medium md:flex">
            <span className="inline-flex items-center gap-1 rounded bg-white px-2 py-0.5 text-zinc-900 shadow-2xs">
              <LayoutGrid className="h-3 w-3" />
              <span>{t("Canvas", "Kanvas")}</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-zinc-500">
              <Columns3 className="h-3 w-3" />
              <span>Board</span>
            </span>
          </div>
          <div className="hidden items-center -space-x-1.5 sm:flex">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-medium text-white ring-2 ring-white">
              AZ
            </span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-medium text-white ring-2 ring-white">
              BJ
            </span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-600 text-[10px] font-medium text-white ring-2 ring-white">
              RS
            </span>
          </div>
          <span className="rounded-md bg-indigo-600 px-2.5 py-1 text-[11px] font-medium text-white">
            {t("Share", "Bagikan")}
          </span>
        </div>
      </div>

      {/* Spatial Canvas Viewport */}
      <div
        className="relative min-h-[410px] px-4 pt-5 pb-10 sm:min-h-[450px] sm:p-8 sm:pb-12"
        style={buildCanvasBackgroundStyle("grid", { x: 0, y: 0, zoom: 1 }, 20)}
      >
        {/* Left-Aligned Cardless Toolbar */}
        <div
          aria-hidden="true"
          className="absolute top-1/2 left-4 z-10 hidden -translate-y-1/2 flex-col gap-1 rounded-xl border border-zinc-200 bg-white p-1.5 shadow-xs sm:flex"
        >
          {TOOLBAR_ICONS.map((tool) => {
            const Icon = tool.icon;
            return (
              <span
                key={tool.label}
                className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                  tool.active ? "bg-indigo-600 text-white" : "text-zinc-500"
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
            );
          })}
        </div>

        {/* Canvas Objects Layout */}
        <div className="relative mx-auto flex max-w-4xl flex-col gap-5 sm:pl-14 lg:flex-row lg:items-center lg:justify-between lg:gap-4">
          {/* Left Column: Dropped PDF Source + Freehand Sketch + Actionable Task Card */}
          <div className="flex w-full flex-col gap-3.5 lg:w-[340px]">
            <div className="inline-flex w-fit items-center gap-2.5 self-start rounded-xl border border-zinc-200 bg-white px-3 py-2 shadow-2xs">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700">
                <FileText className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0 text-left">
                <p className="truncate text-xs font-medium text-zinc-900">
                  {t(
                    "Lecture_05_DB_Normalization.pdf",
                    "Slide_05_Normalisasi_DB.pdf",
                  )}
                </p>
                <p className="text-[10px] tabular-nums text-zinc-500">
                  {t(
                    "24 pages · Indexed in workspace",
                    "24 halaman · Terindeks di workspace",
                  )}
                </p>
              </div>
            </div>

            <div className="relative z-10 rounded-xl border border-zinc-200 bg-white p-4 text-left shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                  {t("Databases", "Basis Data")}
                </span>
                <span className="text-[11px] font-medium tabular-nums text-amber-700">
                  {t("Tomorrow · 23:59", "Besok · 23:59")}
                </span>
              </div>

              <h3 className="mt-2.5 text-sm font-semibold text-zinc-900">
                {t("3NF Schema Normalization & ERD", "Normalisasi Skema 3NF & ERD")}
              </h3>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-zinc-500">
                <Wand2 className="h-3 w-3 text-indigo-500" />
                <span>
                  {t(
                    "Generated by Karsa AI from lecture PDF",
                    "Disusun Karsa AI dari slide materi PDF",
                  )}
                </span>
              </p>

              <ul className="mt-3.5 space-y-2 border-t border-zinc-100 pt-3 text-xs">
                <li className="flex items-center gap-2 text-zinc-400 line-through">
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded bg-emerald-600 text-white">
                    <Check className="h-3 w-3" />
                  </span>
                  <span>
                    {t(
                      "Identify core entities & primary keys",
                      "Identifikasi entitas & atribut kunci",
                    )}
                  </span>
                </li>
                <li className="flex items-center gap-2 text-zinc-700">
                  <span className="h-4 w-4 shrink-0 rounded border border-zinc-300 bg-white" />
                  <span>
                    {t(
                      "Resolve functional dependencies (2NF)",
                      "Urai ketergantungan fungsional (2NF)",
                    )}
                  </span>
                </li>
                <li className="flex items-center gap-2 text-zinc-700">
                  <span className="h-4 w-4 shrink-0 rounded border border-zinc-300 bg-white" />
                  <span>
                    {t(
                      "Eliminate transitive dependencies (3NF)",
                      "Hilangkan ketergantungan transitif (3NF)",
                    )}
                  </span>
                </li>
              </ul>

              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-7 left-5 hidden items-center gap-1.5 sm:flex"
              >
                <svg
                  className="h-6 w-28 text-indigo-500/80"
                  viewBox="0 0 120 26"
                  fill="none"
                >
                  <path
                    d="M4 18 C28 11, 66 9, 108 13"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M12 22 C44 17, 74 16, 98 18"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    opacity="0.6"
                  />
                </svg>
                <span className="flex items-center gap-1">
                  <svg
                    className="h-3.5 w-3.5 text-indigo-600"
                    viewBox="0 0 16 16"
                    fill="currentColor"
                  >
                    <path d="M2 1.5L13.5 7.5L8.2 9.1L6.4 14.5L2 1.5Z" />
                  </svg>
                  <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-medium text-white shadow-xs">
                    Azmi
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* Center Connector SVG */}
          <div
            aria-hidden="true"
            className="hidden flex-1 items-center justify-center lg:flex"
          >
            <svg
              className="h-12 w-full max-w-[110px] text-indigo-400"
              viewBox="0 0 110 48"
              fill="none"
            >
              <path
                d="M4 28 C34 28, 60 18, 102 18"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeDasharray="4 3"
              />
              <path
                d="M96 13 L103 18 L96 23"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          {/* Right Column: Auto-Resource Reference Card + Sticky Note */}
          <div className="flex w-full flex-col gap-4 lg:w-[320px]">
            <div className="rounded-xl border border-indigo-200/80 bg-white p-4 text-left shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-indigo-700">
                  <FileText className="h-3.5 w-3.5" />
                  <span>{t("Linked Reference", "Referensi Otomatis")}</span>
                </span>
                <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-zinc-600">
                  {t("p. 14", "Hal. 14")}
                </span>
              </div>
              <p className="mt-2 truncate text-xs font-semibold text-zinc-900">
                {t(
                  "Lecture_05_DB_Normalization.pdf",
                  "Slide_05_Normalisasi_DB.pdf",
                )}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                {t(
                  "“A relation is in Third Normal Form (3NF) if it is in 2NF and no non-prime attribute is transitively dependent on the primary key.”",
                  "“Suatu relasi berada pada bentuk normal ketiga (3NF) jika sudah memenuhi 2NF dan tidak ada atribut non-kunci yang bergantung transitif pada primary key.”",
                )}
              </p>
            </div>

            <div className="relative rounded-xl border border-amber-200/90 bg-amber-50/90 p-3.5 text-left">
              <p className="text-xs font-medium text-amber-950">
                {t("Discussion Note", "Catatan Diskusi")}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-amber-900/80">
                {t(
                  "Bintang handles the Transactions table, Romi reviews Student–Enrollment keys before 8 PM.",
                  "Bintang pegang tabel Transaksi, Romi cek relasi Mahasiswa–KRS sebelum jam 8 malam.",
                )}
              </p>

              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-2 -bottom-3 flex items-center gap-1"
              >
                <svg
                  className="h-4 w-4 text-emerald-600"
                  viewBox="0 0 16 16"
                  fill="currentColor"
                >
                  <path d="M2 1.5L13.5 7.5L8.2 9.1L6.4 14.5L2 1.5Z" />
                </svg>
                <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-medium text-white shadow-xs">
                  Bintang
                </span>
              </div>
            </div>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="absolute right-4 bottom-3.5 hidden items-center gap-2 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-medium tabular-nums text-zinc-500 sm:flex"
        >
          <span>100%</span>
        </div>
      </div>
    </div>
  );
}
