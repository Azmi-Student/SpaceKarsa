"use client";

import {
  Calendar,
  Check,
  GripHorizontal,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useState, type FormEvent, type PointerEvent } from "react";
import type { TaskSourceType, TaskStatus } from "@/generated/prisma/client";
import type { TaskPatchPayload } from "../hooks/useTaskCards";
import type { TaskCardItem, TaskSubtask } from "../tasks.schema";

interface TaskCardNodeProps {
  taskCard: TaskCardItem;
  isSelected: boolean;
  isInteractive: boolean;
  onSelect: () => void;
  onStartDrag: (event: PointerEvent<HTMLElement>) => void;
  onUpdate: (patch: TaskPatchPayload) => void;
  onDelete: () => void;
}

const STATUS_META: Record<
  TaskStatus,
  { label: string; next: TaskStatus; badgeClass: string }
> = {
  todo: {
    label: "To Do",
    next: "in_progress",
    badgeClass: "bg-zinc-100 text-zinc-700 hover:bg-zinc-200",
  },
  in_progress: {
    label: "Proses",
    next: "done",
    badgeClass: "bg-amber-50 text-amber-700 hover:bg-amber-100",
  },
  done: {
    label: "Selesai",
    next: "todo",
    badgeClass: "bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
  },
};

const SOURCE_LABELS: Record<TaskSourceType, string> = {
  manual: "Manual",
  drop: "Karsa AI · Dokumen",
  voice: "Karsa AI · Suara",
  ocr: "Karsa AI · Kamera",
};

function formatDeadline(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function deriveStatusFromSubtasks(
  subtasks: TaskSubtask[],
  fallback: TaskStatus,
): TaskStatus {
  if (subtasks.length === 0) return fallback;
  const completedCount = subtasks.filter((item) => item.done).length;
  if (completedCount === 0) return "todo";
  if (completedCount === subtasks.length) return "done";
  return "in_progress";
}

export function TaskCardNode({
  taskCard,
  isSelected,
  isInteractive,
  onSelect,
  onStartDrag,
  onUpdate,
  onDelete,
}: TaskCardNodeProps) {
  const [newSubtaskText, setNewSubtaskText] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [isEditingMeta, setIsEditingMeta] = useState(false);
  const [draftTitle, setDraftTitle] = useState(taskCard.title);
  const [draftCourseTag, setDraftCourseTag] = useState(
    taskCard.courseTag ?? "",
  );
  const [draftDeadline, setDraftDeadline] = useState(
    toDatetimeLocalValue(taskCard.deadline),
  );

  const completedCount = taskCard.subtasks.filter((item) => item.done).length;
  const totalCount = taskCard.subtasks.length;
  const progressPct =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const statusMeta = STATUS_META[taskCard.status];
  const isDone = taskCard.status === "done";

  function openMetaEditor() {
    setDraftTitle(taskCard.title);
    setDraftCourseTag(taskCard.courseTag ?? "");
    setDraftDeadline(toDatetimeLocalValue(taskCard.deadline));
    setIsEditingMeta(true);
  }

  function handleSaveMeta(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = draftTitle.trim();
    if (!trimmedTitle) return;

    onUpdate({
      title: trimmedTitle,
      courseTag: draftCourseTag.trim() || null,
      deadline: draftDeadline ? new Date(draftDeadline).toISOString() : null,
    });
    setIsEditingMeta(false);
  }

  function handleToggleSubtask(subtaskId: string) {
    const nextSubtasks = taskCard.subtasks.map((item) =>
      item.id === subtaskId ? { ...item, done: !item.done } : item,
    );
    const nextStatus = deriveStatusFromSubtasks(nextSubtasks, taskCard.status);
    onUpdate({ subtasks: nextSubtasks, status: nextStatus });
  }

  function handleRemoveSubtask(subtaskId: string) {
    const nextSubtasks = taskCard.subtasks.filter(
      (item) => item.id !== subtaskId,
    );
    const nextStatus = deriveStatusFromSubtasks(nextSubtasks, taskCard.status);
    onUpdate({ subtasks: nextSubtasks, status: nextStatus });
  }

  function handleAddSubtask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = newSubtaskText.trim();
    if (!trimmed) return;

    const nextSubtasks: TaskSubtask[] = [
      ...taskCard.subtasks,
      { id: crypto.randomUUID(), text: trimmed, done: false },
    ];
    const nextStatus = deriveStatusFromSubtasks(nextSubtasks, taskCard.status);
    onUpdate({ subtasks: nextSubtasks, status: nextStatus });
    setNewSubtaskText("");
  }

  return (
    <article
      data-canvas-node="true"
      onPointerDown={(event) => {
        if (!isInteractive) return;
        event.stopPropagation();
        onSelect();
      }}
      style={{
        transform: `translate3d(${taskCard.posX}px, ${taskCard.posY}px, 0)`,
        width: 316,
      }}
      className={`absolute top-0 left-0 rounded-xl border border-zinc-200 bg-white shadow-xs transition-shadow ${
        isSelected ? "ring-2 ring-indigo-600 ring-offset-2" : ""
      }`}
    >
      {/* Drag Handle */}
      <div
        onPointerDown={(event) => {
          if (!isInteractive) return;
          event.stopPropagation();
          onSelect();
          onStartDrag(event);
        }}
        className={`flex h-6 touch-none items-center justify-center rounded-t-xl border-b border-zinc-100 ${
          isInteractive ? "cursor-grab active:cursor-grabbing" : ""
        }`}
      >
        <GripHorizontal className="h-3.5 w-3.5 text-zinc-300" />
      </div>

      <div className="p-4">
        {isEditingMeta ? (
          <form
            onSubmit={handleSaveMeta}
            onPointerDown={(event) => event.stopPropagation()}
            className="space-y-2.5"
          >
            <input
              type="text"
              autoFocus
              required
              maxLength={160}
              value={draftTitle}
              onChange={(event) => setDraftTitle(event.target.value)}
              placeholder="Judul tugas..."
              className="h-8 w-full rounded-lg border border-indigo-500 bg-white px-2.5 text-sm font-medium text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
            />
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="text"
                maxLength={60}
                value={draftCourseTag}
                onChange={(event) => setDraftCourseTag(event.target.value)}
                placeholder="Mata kuliah"
                className="h-8 rounded-lg border border-zinc-200 bg-zinc-50 px-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
              <input
                type="datetime-local"
                value={draftDeadline}
                onChange={(event) => setDraftDeadline(event.target.value)}
                className="h-8 rounded-lg border border-zinc-200 bg-zinc-50 px-2 text-[11px] text-zinc-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setIsEditingMeta(false)}
                className="h-7 cursor-pointer rounded-md px-2.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100"
              >
                Batal
              </button>
              <button
                type="submit"
                className="h-7 cursor-pointer rounded-md bg-indigo-600 px-2.5 text-xs font-medium text-white hover:bg-indigo-700"
              >
                Simpan
              </button>
            </div>
          </form>
        ) : (
          <>
            {/* Top Metadata Row */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {taskCard.courseTag && (
                  <span className="max-w-[140px] truncate rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                    {taskCard.courseTag}
                  </span>
                )}
                <button
                  type="button"
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={() => onUpdate({ status: statusMeta.next })}
                  disabled={!isInteractive}
                  title="Klik untuk ubah status tugas"
                  className={`cursor-pointer rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors disabled:cursor-default ${statusMeta.badgeClass}`}
                >
                  {statusMeta.label}
                </button>
              </div>

              {taskCard.deadline && (
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-medium tabular-nums ${
                    isDone ? "text-emerald-700" : "text-amber-700"
                  }`}
                >
                  <Calendar className="h-3 w-3" />
                  <span>{formatDeadline(taskCard.deadline)}</span>
                </span>
              )}
            </div>

            {/* Task Title */}
            <h3
              onDoubleClick={() => {
                if (isInteractive) openMetaEditor();
              }}
              title={isInteractive ? "Klik ganda untuk edit judul" : undefined}
              className={`mt-2.5 text-sm leading-snug font-semibold ${
                isDone ? "text-zinc-400 line-through" : "text-zinc-900"
              }`}
            >
              {taskCard.title}
            </h3>
          </>
        )}

        {/* Progress Bar */}
        {totalCount > 0 && (
          <div className="mt-3 space-y-1">
            <div className="flex items-center justify-between text-[11px] tabular-nums text-zinc-500">
              <span>Progres checklist</span>
              <span>
                {completedCount}/{totalCount}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
              <div
                className={`h-full rounded-full transition-all ${
                  isDone ? "bg-emerald-600" : "bg-indigo-600"
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Subtasks Checklist */}
        <ul
          onPointerDown={(event) => event.stopPropagation()}
          className="mt-3.5 space-y-2 border-t border-zinc-100 pt-3"
        >
          {taskCard.subtasks.length === 0 ? (
            <li className="text-xs text-zinc-400">Belum ada sub-task.</li>
          ) : (
            taskCard.subtasks.map((subtask) => (
              <li
                key={subtask.id}
                className="group flex items-start justify-between gap-2 text-xs"
              >
                <button
                  type="button"
                  disabled={!isInteractive}
                  onClick={() => handleToggleSubtask(subtask.id)}
                  className="flex min-w-0 flex-1 cursor-pointer items-start gap-2 text-left disabled:cursor-default"
                >
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                      subtask.done
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-zinc-300 bg-white hover:border-indigo-500"
                    }`}
                  >
                    {subtask.done && <Check className="h-3 w-3" />}
                  </span>
                  <span
                    className={`leading-relaxed break-words ${
                      subtask.done
                        ? "text-zinc-400 line-through"
                        : "text-zinc-700"
                    }`}
                  >
                    {subtask.text}
                  </span>
                </button>

                {isInteractive && (
                  <button
                    type="button"
                    onClick={() => handleRemoveSubtask(subtask.id)}
                    aria-label="Hapus sub-task"
                    className="mt-0.5 flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded text-zinc-300 opacity-0 transition-opacity group-hover:opacity-100 hover:text-red-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </li>
            ))
          )}
        </ul>

        {/* Inline Add Subtask when selected */}
        {isSelected && isInteractive && (
          <form
            onSubmit={handleAddSubtask}
            onPointerDown={(event) => event.stopPropagation()}
            className="mt-3 flex items-center gap-1.5"
          >
            <input
              type="text"
              maxLength={300}
              value={newSubtaskText}
              onChange={(event) => setNewSubtaskText(event.target.value)}
              placeholder="Tambah sub-task..."
              className="h-8 min-w-0 flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-600 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Tambah sub-task"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-zinc-900 text-white transition-colors hover:bg-zinc-800"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </form>
        )}

        {/* Footer */}
        <div
          onPointerDown={(event) => event.stopPropagation()}
          className="mt-3.5 flex items-center justify-between border-t border-zinc-100 pt-2.5"
        >
          <span className="text-[11px] text-zinc-400">
            {SOURCE_LABELS[taskCard.sourceType]}
          </span>

          {isInteractive && (
            <div className="flex items-center gap-1">
              {!confirmingDelete && !isEditingMeta && (
                <button
                  type="button"
                  onClick={openMetaEditor}
                  title="Edit judul, mata kuliah, & deadline"
                  aria-label="Edit detail tugas"
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              )}

              {confirmingDelete ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={onDelete}
                    className="h-7 cursor-pointer rounded-md bg-red-600 px-2 text-[11px] font-medium text-white hover:bg-red-700"
                  >
                    Hapus
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    className="h-7 cursor-pointer rounded-md px-2 text-[11px] font-medium text-zinc-600 hover:bg-zinc-100"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  title="Hapus kartu tugas"
                  aria-label="Hapus kartu tugas"
                  className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
