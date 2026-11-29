"use client";

import {
  Calendar,
  Check,
  Crosshair,
  Plus,
  Trash2,
  Wand2,
} from "lucide-react";
import { useMemo, useState, type DragEvent } from "react";
import type { TaskStatus } from "@/generated/prisma/client";
import type { TaskPatchPayload } from "../hooks/useTaskCards";
import {
  deriveStatusFromSubtasks,
  getDeadlineBadgeMeta,
  TASK_STATUS_META,
  TASK_STATUS_ORDER,
} from "../tasks.presenter";
import type { TaskCardItem } from "../tasks.schema";

interface TaskBoardViewProps {
  taskCards: TaskCardItem[];
  isKarsaAiOpen: boolean;
  onUpdateTask: (taskId: string, patch: TaskPatchPayload) => void;
  onDeleteTask: (taskId: string) => void;
  onFocusCardInCanvas: (taskId: string) => void;
  onOpenManualTask: () => void;
  onOpenKarsaAi: () => void;
}

export function TaskBoardView({
  taskCards,
  isKarsaAiOpen,
  onUpdateTask,
  onDeleteTask,
  onFocusCardInCanvas,
  onOpenManualTask,
  onOpenKarsaAi,
}: TaskBoardViewProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);
  const [selectedCourse, setSelectedCourse] = useState<string>("all");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const courseTags = useMemo(() => {
    const tags = new Set<string>();
    for (const card of taskCards) {
      if (card.courseTag?.trim()) {
        tags.add(card.courseTag.trim());
      }
    }
    return Array.from(tags).sort((a, b) => a.localeCompare(b, "id"));
  }, [taskCards]);

  const activeCourse =
    selectedCourse !== "all" && courseTags.includes(selectedCourse)
      ? selectedCourse
      : "all";

  const filteredCards = useMemo(
    () =>
      activeCourse === "all"
        ? taskCards
        : taskCards.filter((card) => card.courseTag?.trim() === activeCourse),
    [activeCourse, taskCards],
  );

  const columns = useMemo(
    () =>
      TASK_STATUS_ORDER.map((status) => ({
        status,
        meta: TASK_STATUS_META[status],
        cards: filteredCards.filter((card) => card.status === status),
      })),
    [filteredCards],
  );

  const doneCount = filteredCards.filter((c) => c.status === "done").length;

  function handleDragStart(event: DragEvent<HTMLElement>, cardId: string) {
    setDraggingId(cardId);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", cardId);
  }

  function handleDragEnd() {
    setDraggingId(null);
    setDragOverColumn(null);
  }

  function handleColumnDragOver(
    event: DragEvent<HTMLElement>,
    status: TaskStatus,
  ) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (dragOverColumn !== status) {
      setDragOverColumn(status);
    }
  }

  function handleColumnDrop(event: DragEvent<HTMLElement>, status: TaskStatus) {
    event.preventDefault();
    const cardId = draggingId || event.dataTransfer.getData("text/plain");
    setDraggingId(null);
    setDragOverColumn(null);
    if (!cardId) return;

    const target = taskCards.find((card) => card.id === cardId);
    if (!target || target.status === status) return;
    onUpdateTask(cardId, { status });
  }

  function handleToggleSubtask(card: TaskCardItem, subtaskId: string) {
    const nextSubtasks = card.subtasks.map((item) =>
      item.id === subtaskId ? { ...item, done: !item.done } : item,
    );
    const nextStatus = deriveStatusFromSubtasks(nextSubtasks, card.status);
    onUpdateTask(card.id, { subtasks: nextSubtasks, status: nextStatus });
  }

  return (
    <div
      className={`flex h-full flex-col overflow-hidden bg-zinc-50 transition-[padding] duration-200 ${
        isKarsaAiOpen ? "sm:pr-[396px]" : ""
      }`}
    >
      {/* Board Sub-header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 bg-white px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">
              Papan Tugas Kelompok
            </h2>
            <p className="text-xs text-zinc-500 tabular-nums">
              {filteredCards.length} kartu tugas · {doneCount} selesai · Seret
              kartu antar kolom untuk ubah status
            </p>
          </div>

          {courseTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => setSelectedCourse("all")}
                className={`h-7 cursor-pointer rounded-full px-2.5 text-xs font-medium transition-colors ${
                  activeCourse === "all"
                    ? "bg-zinc-900 text-white"
                    : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                }`}
              >
                Semua
              </button>
              {courseTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedCourse(tag)}
                  className={`h-7 max-w-[140px] cursor-pointer truncate rounded-full px-2.5 text-xs font-medium transition-colors ${
                    activeCourse === tag
                      ? "bg-indigo-600 text-white"
                      : "bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenKarsaAi}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100"
          >
            <Wand2 className="h-3.5 w-3.5" />
            <span>Buat via Karsa AI</span>
          </button>
          <button
            type="button"
            onClick={onOpenManualTask}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-medium text-white transition-colors hover:bg-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Task Manual</span>
          </button>
        </div>
      </div>

      {/* 3-Column Kanban Grid */}
      <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
        {taskCards.length === 0 ? (
          <div className="mx-auto mt-12 max-w-md rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center">
            <h3 className="text-sm font-semibold text-zinc-900">
              Belum ada kartu tugas di ruang kerja ini
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-500">
              Buat kartu tugas manual atau minta{" "}
              <span className="font-medium text-zinc-700">Karsa AI Agent</span>{" "}
              memecah soal kuliah & dokumen menjadi checklist otomatis.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={onOpenKarsaAi}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-medium text-white transition-colors hover:bg-indigo-700"
              >
                <Wand2 className="h-3.5 w-3.5" />
                <span>Buka Karsa AI Agent</span>
              </button>
              <button
                type="button"
                onClick={onOpenManualTask}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Manual</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 md:grid-cols-3">
            {columns.map(({ status, meta, cards }) => {
              const isDropTarget = dragOverColumn === status;
              return (
                <section
                  key={status}
                  onDragOver={(event) => handleColumnDragOver(event, status)}
                  onDragLeave={() => {
                    if (dragOverColumn === status) setDragOverColumn(null);
                  }}
                  onDrop={(event) => handleColumnDrop(event, status)}
                  className={`flex min-h-[320px] flex-col rounded-2xl border p-3 transition-colors ${
                    isDropTarget
                      ? "border-indigo-400 bg-indigo-50/40"
                      : meta.columnAccent
                  }`}
                >
                  {/* Column Header */}
                  <div className="mb-3 flex items-center justify-between px-1">
                    <div className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                      <h3 className="text-xs font-semibold text-zinc-800">
                        {meta.label}
                      </h3>
                    </div>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-600 ring-1 ring-zinc-200/80 tabular-nums">
                      {cards.length}
                    </span>
                  </div>

                  {/* Column Cards */}
                  <div className="flex-1 space-y-2.5">
                    {cards.length === 0 ? (
                      <div className="flex h-24 items-center justify-center rounded-xl border border-dashed border-zinc-200/90 px-3 text-center text-xs text-zinc-400">
                        Lepas kartu di sini untuk memindahkan ke {meta.label}
                      </div>
                    ) : (
                      cards.map((card) => {
                        const completed = card.subtasks.filter(
                          (s) => s.done,
                        ).length;
                        const total = card.subtasks.length;
                        const pct =
                          total > 0 ? Math.round((completed / total) * 100) : 0;
                        const isDone = card.status === "done";
                        const deadlineMeta = card.deadline
                          ? getDeadlineBadgeMeta(card.deadline, isDone)
                          : null;
                        const isDragging = draggingId === card.id;

                        return (
                          <article
                            key={card.id}
                            draggable
                            onDragStart={(event) =>
                              handleDragStart(event, card.id)
                            }
                            onDragEnd={handleDragEnd}
                            className={`rounded-xl border border-zinc-200 bg-white p-3.5 shadow-2xs transition-all hover:border-zinc-300 ${
                              isDragging ? "scale-[0.98] opacity-50" : "cursor-grab active:cursor-grabbing"
                            }`}
                          >
                            {/* Metadata Badges */}
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              {card.courseTag ? (
                                <span className="max-w-[140px] truncate rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                                  {card.courseTag}
                                </span>
                              ) : (
                                <span />
                              )}

                              {deadlineMeta && (
                                <span
                                  title={deadlineMeta.title}
                                  className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${deadlineMeta.className}`}
                                >
                                  <Calendar className="h-3 w-3 shrink-0" />
                                  <span>{deadlineMeta.text}</span>
                                </span>
                              )}
                            </div>

                            {/* Title */}
                            <h4
                              className={`mt-2 text-sm leading-snug font-semibold ${
                                isDone
                                  ? "text-zinc-400 line-through"
                                  : "text-zinc-900"
                              }`}
                            >
                              {card.title}
                            </h4>

                            {/* Progress */}
                            {total > 0 && (
                              <div className="mt-2.5 space-y-1">
                                <div className="flex items-center justify-between text-[11px] text-zinc-500 tabular-nums">
                                  <span>Checklist</span>
                                  <span>
                                    {completed}/{total}
                                  </span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100">
                                  <div
                                    className={`h-full rounded-full transition-all ${
                                      isDone ? "bg-emerald-600" : "bg-indigo-600"
                                    }`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            )}

                            {/* Interactive Subtasks */}
                            {card.subtasks.length > 0 && (
                              <ul className="mt-3 space-y-1.5 border-t border-zinc-100 pt-2.5">
                                {card.subtasks.map((subtask) => (
                                  <li
                                    key={subtask.id}
                                    className="flex items-start gap-2 text-xs"
                                  >
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleToggleSubtask(card, subtask.id)
                                      }
                                      aria-label={
                                        subtask.done
                                          ? "Tandai belum selesai"
                                          : "Tandai selesai"
                                      }
                                      className={`mt-0.5 flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded border transition-colors ${
                                        subtask.done
                                          ? "border-emerald-600 bg-emerald-600 text-white"
                                          : "border-zinc-300 bg-white hover:border-indigo-500"
                                      }`}
                                    >
                                      {subtask.done && (
                                        <Check className="h-3 w-3" />
                                      )}
                                    </button>
                                    <div className="min-w-0 flex-1">
                                      <span
                                        onClick={() =>
                                          handleToggleSubtask(card, subtask.id)
                                        }
                                        className={`block cursor-pointer leading-snug break-words ${
                                          subtask.done
                                            ? "text-zinc-400 line-through"
                                            : "text-zinc-700"
                                        }`}
                                      >
                                        {subtask.text}
                                      </span>
                                      {subtask.assigneeName && (
                                        <span className="mt-0.5 inline-block rounded-full bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700">
                                          @{subtask.assigneeName}
                                        </span>
                                      )}
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            )}

                            {/* Card Footer Actions */}
                            <div className="mt-3 flex items-center justify-between gap-2 border-t border-zinc-100 pt-2.5">
                              <select
                                aria-label="Pindah status kartu"
                                value={card.status}
                                onChange={(event) =>
                                  onUpdateTask(card.id, {
                                    status: event.target.value as TaskStatus,
                                  })
                                }
                                className="h-7 cursor-pointer rounded-md border border-zinc-200 bg-zinc-50 px-1.5 text-[11px] font-medium text-zinc-700 focus:border-indigo-500 focus:bg-white focus:outline-none"
                              >
                                {TASK_STATUS_ORDER.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {TASK_STATUS_META[opt].label}
                                  </option>
                                ))}
                              </select>

                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => onFocusCardInCanvas(card.id)}
                                  title="Buka posisi kartu di kanvas"
                                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 text-[11px] font-medium text-zinc-600 transition-colors hover:border-indigo-300 hover:text-indigo-700"
                                >
                                  <Crosshair className="h-3 w-3" />
                                  <span>Kanvas</span>
                                </button>

                                {confirmDeleteId === card.id ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setConfirmDeleteId(null);
                                      onDeleteTask(card.id);
                                    }}
                                    className="h-7 cursor-pointer rounded-md bg-red-600 px-2 text-[11px] font-medium text-white hover:bg-red-700"
                                  >
                                    Hapus
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(card.id)}
                                    aria-label="Hapus kartu tugas"
                                    title="Hapus kartu tugas"
                                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>

                  {status === "todo" && (
                    <button
                      type="button"
                      onClick={onOpenManualTask}
                      className="mt-3 flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-zinc-300 bg-white/70 text-xs font-medium text-zinc-600 transition-colors hover:border-indigo-300 hover:bg-white hover:text-indigo-700"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Tambah tugas</span>
                    </button>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
