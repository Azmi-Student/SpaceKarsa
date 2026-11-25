"use client";

import { FileText, Wand2, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { TaskSubtask } from "../tasks.schema";

export interface SelectableWorkspaceDoc {
  documentId: string;
  fileName: string;
  docType: "task" | "material";
}

interface KarsaAiDialogProps {
  documents: SelectableWorkspaceDoc[];
  isSubmitting: boolean;
  error: { code?: string; message: string } | null;
  onClearError: () => void;
  onClose: () => void;
  onGenerateAi: (input: {
    text?: string;
    documentId?: string;
  }) => Promise<void>;
  onCreateManual: (input: {
    title: string;
    courseTag?: string | null;
    deadline?: string | null;
    subtasks: TaskSubtask[];
  }) => Promise<void>;
}

type DialogTab = "ai" | "manual";

export function KarsaAiDialog({
  documents,
  isSubmitting,
  error,
  onClearError,
  onClose,
  onGenerateAi,
  onCreateManual,
}: KarsaAiDialogProps) {
  const [tab, setTab] = useState<DialogTab>("ai");

  // AI tab state
  const [promptText, setPromptText] = useState("");
  const [selectedDocId, setSelectedDocId] = useState<string>("");

  // Manual tab state
  const [manualTitle, setManualTitle] = useState("");
  const [manualCourseTag, setManualCourseTag] = useState("");
  const [manualDeadline, setManualDeadline] = useState("");
  const [manualSubtasksRaw, setManualSubtasksRaw] = useState("");

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSubmitting, onClose]);

  function switchTab(next: DialogTab) {
    setTab(next);
    onClearError();
  }

  async function handleAiSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = promptText.trim();
    if (!trimmed && !selectedDocId) return;

    await onGenerateAi({
      ...(trimmed ? { text: trimmed } : {}),
      ...(selectedDocId ? { documentId: selectedDocId } : {}),
    });
  }

  async function handleManualSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = manualTitle.trim();
    if (!title) return;

    const subtasks: TaskSubtask[] = manualSubtasksRaw
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 20)
      .map((text) => ({
        id: crypto.randomUUID(),
        text,
        done: false,
      }));

    await onCreateManual({
      title,
      courseTag: manualCourseTag.trim() || null,
      deadline: manualDeadline ? new Date(manualDeadline).toISOString() : null,
      subtasks,
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="karsa-ai-dialog-title"
      onPointerDown={(event) => event.stopPropagation()}
      className="fixed inset-0 z-50 flex items-end justify-center bg-zinc-900/35 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
    >
      <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-zinc-200 bg-white p-5 shadow-lg sm:rounded-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="karsa-ai-dialog-title"
              className="text-base font-semibold text-zinc-900"
            >
              Buat Actionable Task Card
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Ekstrak instruksi tugas otomatis dengan Karsa AI atau susun manual
              di kanvas.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Tutup dialog"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Clean Tab Switcher */}
        <div
          role="tablist"
          className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-zinc-100 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "ai"}
            onClick={() => switchTab("ai")}
            disabled={isSubmitting}
            className={`flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors ${
              tab === "ai"
                ? "bg-white text-zinc-900 shadow-2xs"
                : "text-zinc-600 hover:text-zinc-900"
            }`}
          >
            <Wand2 className="h-3.5 w-3.5" />
            <span>Karsa AI</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "manual"}
            onClick={() => switchTab("manual")}
            disabled={isSubmitting}
            className={`flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors ${
              tab === "manual"
                ? "bg-white text-zinc-900 shadow-2xs"
                : "text-zinc-600 hover:text-zinc-900"
            }`}
          >
            <span>Buat Manual</span>
          </button>
        </div>

        {tab === "ai" ? (
          <form onSubmit={handleAiSubmit} className="mt-4 space-y-4">
            {documents.length > 0 && (
              <div className="space-y-1.5">
                <label
                  htmlFor="ai-doc-source"
                  className="block text-xs font-medium text-zinc-700"
                >
                  Ambil dari dokumen di kanvas{" "}
                  <span className="font-normal text-zinc-400">(opsional)</span>
                </label>
                <div className="relative">
                  <FileText className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <select
                    id="ai-doc-source"
                    value={selectedDocId}
                    onChange={(event) => setSelectedDocId(event.target.value)}
                    disabled={isSubmitting}
                    className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 pr-3 pl-9 text-sm text-zinc-900 focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
                  >
                    <option value="">— Tanpa dokumen (input teks saja) —</option>
                    {documents.map((doc) => (
                      <option key={doc.documentId} value={doc.documentId}>
                        {doc.fileName} (
                        {doc.docType === "task" ? "Soal Tugas" : "Materi"})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="ai-task-prompt"
                className="block text-xs font-medium text-zinc-700"
              >
                Instruksi atau soal tugas
              </label>
              <textarea
                id="ai-task-prompt"
                rows={4}
                maxLength={12000}
                value={promptText}
                onChange={(event) => setPromptText(event.target.value)}
                disabled={isSubmitting}
                placeholder="Contoh: Kerjakan tugas Basis Data normalisasi sampai 3NF dan buat ERD untuk studi kasus perpustakaan, dikumpulkan besok jam 23.59."
                className="w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 text-sm text-zinc-900 placeholder:text-zinc-400 transition-colors focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/15 disabled:opacity-60"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="space-y-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
              >
                <p className="font-medium">{error.message}</p>
                {error.code === "AI_NOT_CONFIGURED" && (
                  <button
                    type="button"
                    onClick={() => switchTab("manual")}
                    className="cursor-pointer font-semibold text-indigo-700 underline hover:text-indigo-800"
                  >
                    Beralih ke tab Buat Manual →
                  </button>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button
                variant="secondary"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={
                  isSubmitting || (!promptText.trim() && !selectedDocId)
                }
              >
                {isSubmitting ? "Memproses dengan AI..." : "Generate Task Card"}
              </Button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleManualSubmit} className="mt-4 space-y-3.5">
            <Input
              id="manual-task-title"
              label="Judul tugas"
              type="text"
              required
              maxLength={160}
              value={manualTitle}
              onChange={(event) => setManualTitle(event.target.value)}
              placeholder="Contoh: Normalisasi Skema 3NF & ERD"
              disabled={isSubmitting}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                id="manual-task-course"
                label="Mata kuliah (opsional)"
                type="text"
                maxLength={60}
                value={manualCourseTag}
                onChange={(event) => setManualCourseTag(event.target.value)}
                placeholder="Contoh: Basis Data"
                disabled={isSubmitting}
              />

              <Input
                id="manual-task-deadline"
                label="Tenggat waktu (opsional)"
                type="datetime-local"
                value={manualDeadline}
                onChange={(event) => setManualDeadline(event.target.value)}
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="manual-task-subtasks"
                className="block text-xs font-medium text-zinc-700"
              >
                Daftar sub-task{" "}
                <span className="font-normal text-zinc-400">
                  (opsional, 1 baris per item)
                </span>
              </label>
              <textarea
                id="manual-task-subtasks"
                rows={4}
                value={manualSubtasksRaw}
                onChange={(event) => setManualSubtasksRaw(event.target.value)}
                disabled={isSubmitting}
                placeholder={"Identifikasi entitas & primary key\nUrai ketergantungan fungsional (2NF)\nHilangkan ketergantungan transitif (3NF)"}
                className="w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50/70 p-3 text-sm text-zinc-900 placeholder:text-zinc-400 transition-colors focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/15 disabled:opacity-60"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {error.message}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button
                variant="secondary"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={isSubmitting || !manualTitle.trim()}
              >
                {isSubmitting ? "Menyimpan..." : "Simpan Task Card"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
