"use client";

import { ListChecks, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useI18n } from "@/lib/i18n/context";
import type { TaskSubtask } from "../tasks.schema";

interface ManualTaskDialogProps {
  isSubmitting: boolean;
  error: { code?: string; message: string } | null;
  onClose: () => void;
  onCreateManual: (input: {
    title: string;
    courseTag?: string | null;
    deadline?: string | null;
    subtasks: TaskSubtask[];
  }) => Promise<void>;
}

export function ManualTaskDialog({
  isSubmitting,
  error,
  onClose,
  onCreateManual,
}: ManualTaskDialogProps) {
  const { t } = useI18n();
  const [title, setTitle] = useState("");
  const [courseTag, setCourseTag] = useState("");
  const [deadline, setDeadline] = useState("");
  const [subtasksRaw, setSubtasksRaw] = useState("");

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSubmitting, onClose]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    const subtasks: TaskSubtask[] = subtasksRaw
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
      title: trimmedTitle,
      courseTag: courseTag.trim() || null,
      deadline: deadline ? new Date(deadline).toISOString() : null,
      subtasks,
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-task-dialog-title"
      onPointerDown={(event) => event.stopPropagation()}
      onWheel={(event) => event.stopPropagation()}
      className="animate-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-zinc-900/35 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
    >
      <div className="animate-modal-in max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-t-2xl border border-zinc-200 bg-white p-5 shadow-lg sm:rounded-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700">
              <ListChecks className="h-4 w-4" />
            </span>
            <div>
              <h2
                id="manual-task-dialog-title"
                className="text-sm font-semibold text-zinc-900"
              >
                {t("Create Task Card", "Buat Kartu Tugas")}
              </h2>
              <p className="text-xs text-zinc-500">
                {t(
                  "Organize task checklists and deadlines right on your canvas.",
                  "Susun checklist tugas & tenggat langsung di kanvas.",
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label={t("Close dialog", "Tutup dialog")}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <Input
            id="manual-task-title"
            label={t("Task title", "Judul tugas")}
            type="text"
            required
            autoFocus
            maxLength={160}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={t(
              "e.g. 3NF Schema Normalization & ERD",
              "Contoh: Normalisasi Skema 3NF & ERD",
            )}
            disabled={isSubmitting}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              id="manual-task-course"
              label={t("Course (optional)", "Mata kuliah (opsional)")}
              type="text"
              maxLength={60}
              value={courseTag}
              onChange={(event) => setCourseTag(event.target.value)}
              placeholder={t("e.g. Database Systems", "Contoh: Basis Data")}
              disabled={isSubmitting}
            />

            <Input
              id="manual-task-deadline"
              label={t("Deadline (optional)", "Tenggat waktu (opsional)")}
              type="datetime-local"
              value={deadline}
              onChange={(event) => setDeadline(event.target.value)}
              disabled={isSubmitting}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="manual-task-subtasks"
              className="block text-xs font-medium text-zinc-700"
            >
              {t("Subtask checklist", "Daftar sub-task")}{" "}
              <span className="font-normal text-zinc-400">
                {t("(optional, 1 line per item)", "(opsional, 1 baris per item)")}
              </span>
            </label>
            <textarea
              id="manual-task-subtasks"
              rows={4}
              spellCheck={false}
              value={subtasksRaw}
              onChange={(event) => setSubtasksRaw(event.target.value)}
              disabled={isSubmitting}
              placeholder={t(
                "Identify entities & primary keys\nResolve functional dependencies (2NF)\nRemove transitive dependencies (3NF)",
                "Identifikasi entitas & primary key\nUrai ketergantungan fungsional (2NF)\nHilangkan ketergantungan transitif (3NF)",
              )}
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
              {t("Cancel", "Batal")}
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={isSubmitting || !title.trim()}
            >
              {isSubmitting
                ? t("Saving...", "Menyimpan...")
                : t("Save Task Card", "Simpan Task Card")}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
