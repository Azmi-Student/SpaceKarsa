"use client";

import {
  Calendar,
  Check,
  ChevronDown,
  GripHorizontal,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { useState, type FormEvent, type PointerEvent } from "react";
import type { TaskSourceType } from "@/generated/prisma/client";
import { useI18n } from "@/lib/i18n/context";
import type { WorkspaceMemberSummary } from "@/modules/workspaces/workspaces.schema";
import type { TaskPatchPayload } from "../hooks/useTaskCards";
import {
  addSubtaskItem,
  assignSubtaskItem,
  getDeadlineBadgeMeta,
  getTaskStatusLabel,
  MAX_TASK_SUBTASKS,
  removeSubtaskItem,
  renameSubtaskItem,
  TASK_STATUS_META,
  TASK_STATUS_ORDER,
  toDatetimeLocalValue,
  toggleSubtaskItem,
} from "../tasks.presenter";
import type { TaskCardItem, TaskSubtask } from "../tasks.schema";

interface TaskCardNodeProps {
  taskCard: TaskCardItem;
  members: WorkspaceMemberSummary[];
  isSelected: boolean;
  isInteractive: boolean;
  onSelect: () => void;
  onStartDrag: (event: PointerEvent<HTMLElement>) => void;
  onUpdate: (patch: TaskPatchPayload) => void;
  onDelete: () => void;
}

const SOURCE_LABELS: Record<TaskSourceType, { en: string; id: string }> = {
  manual: { en: "Manual", id: "Manual" },
  drop: { en: "Karsa AI · Document", id: "Karsa AI · Dokumen" },
  voice: { en: "Karsa AI · Voice", id: "Karsa AI · Suara" },
  ocr: { en: "Karsa AI · Camera", id: "Karsa AI · Kamera" },
};

export function TaskCardNode({
  taskCard,
  members,
  isSelected,
  isInteractive,
  onSelect,
  onStartDrag,
  onUpdate,
  onDelete,
}: TaskCardNodeProps) {
  const { locale, t } = useI18n();
  const [newSubtaskText, setNewSubtaskText] = useState("");
  const [editingSubtaskId, setEditingSubtaskId] = useState<string | null>(null);
  const [assigningSubtaskId, setAssigningSubtaskId] = useState<string | null>(
    null,
  );
  const [draftSubtaskText, setDraftSubtaskText] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [isStatusMenuOpen, setIsStatusMenuOpen] = useState(false);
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

  const statusMeta = TASK_STATUS_META[taskCard.status];
  const isDone = taskCard.status === "done";
  const deadlineMeta = taskCard.deadline
    ? getDeadlineBadgeMeta(taskCard.deadline, isDone, locale)
    : null;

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
    onUpdate(toggleSubtaskItem(taskCard.subtasks, subtaskId, taskCard.status));
  }

  function handleRemoveSubtask(subtaskId: string) {
    onUpdate(removeSubtaskItem(taskCard.subtasks, subtaskId, taskCard.status));
    if (editingSubtaskId === subtaskId) {
      setEditingSubtaskId(null);
      setDraftSubtaskText("");
    }
  }

  function startEditSubtask(subtask: TaskSubtask) {
    setEditingSubtaskId(subtask.id);
    setDraftSubtaskText(subtask.text);
  }

  function commitEditSubtask(subtaskId: string) {
    const nextSubtasks = renameSubtaskItem(
      taskCard.subtasks,
      subtaskId,
      draftSubtaskText,
    );
    setEditingSubtaskId(null);
    setDraftSubtaskText("");
    if (nextSubtasks) {
      onUpdate({ subtasks: nextSubtasks });
    }
  }

  function handleAssignSubtask(subtaskId: string, assigneeName: string | null) {
    onUpdate({
      subtasks: assignSubtaskItem(taskCard.subtasks, subtaskId, assigneeName),
    });
    setAssigningSubtaskId(null);
  }

  function handleAddSubtask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = addSubtaskItem(
      taskCard.subtasks,
      newSubtaskText,
      taskCard.status,
    );
    if (!next) return;
    onUpdate(next);
    setNewSubtaskText("");
  }

  return (
    <article
      data-canvas-node="true"
      data-canvas-node-id={taskCard.id}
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
              placeholder={t("Task title...", "Judul tugas...")}
              className="h-8 w-full rounded-lg border border-indigo-500 bg-white px-2.5 text-sm font-medium text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
            />
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="text"
                maxLength={60}
                value={draftCourseTag}
                onChange={(event) => setDraftCourseTag(event.target.value)}
                placeholder={t("Course", "Mata kuliah")}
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
                {t("Cancel", "Batal")}
              </button>
              <button
                type="submit"
                className="h-7 cursor-pointer rounded-md bg-indigo-600 px-2.5 text-xs font-medium text-white hover:bg-indigo-700"
              >
                {t("Save", "Simpan")}
              </button>
            </div>
          </form>
        ) : (
          <>
            {/* Top Metadata Row */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex items-center gap-1.5">
                {taskCard.courseTag && (
                  <span className="max-w-[130px] truncate rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                    {taskCard.courseTag}
                  </span>
                )}
                <button
                  type="button"
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={() => setIsStatusMenuOpen((prev) => !prev)}
                  disabled={!isInteractive}
                  title={t("Change task status", "Ubah status tugas")}
                  aria-expanded={isStatusMenuOpen}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors disabled:cursor-default ${statusMeta.badgeClass}`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotClass}`} />
                  <span>{getTaskStatusLabel(taskCard.status, locale)}</span>
                  {isInteractive && <ChevronDown className="h-3 w-3 opacity-65" />}
                </button>

                {isStatusMenuOpen && isInteractive && (
                  <div
                    onPointerDown={(event) => event.stopPropagation()}
                    className="animate-modal-in absolute top-7 left-0 z-30 w-36 rounded-lg border border-zinc-200 bg-white p-1 shadow-md"
                  >
                    {TASK_STATUS_ORDER.map((statusOption) => {
                      const optMeta = TASK_STATUS_META[statusOption];
                      const active = taskCard.status === statusOption;
                      return (
                        <button
                          key={statusOption}
                          type="button"
                          onClick={() => {
                            setIsStatusMenuOpen(false);
                            if (!active) {
                              onUpdate({ status: statusOption });
                            }
                          }}
                          className={`flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs font-medium transition-colors ${
                            active
                              ? "bg-indigo-50 text-indigo-700"
                              : "text-zinc-700 hover:bg-zinc-100"
                          }`}
                        >
                          <span
                            className={`h-2 w-2 rounded-full ${optMeta.dotClass}`}
                          />
                          <span>{getTaskStatusLabel(statusOption, locale)}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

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

            {/* Task Title */}
            <h3
              onDoubleClick={() => {
                if (isInteractive) openMetaEditor();
              }}
              title={
                isInteractive
                  ? t("Double-click to edit title", "Klik ganda untuk edit judul")
                  : undefined
              }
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
              <span>{t("Checklist progress", "Progres checklist")}</span>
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
            <li className="text-xs text-zinc-400">
              {t("No subtasks yet.", "Belum ada sub-task.")}
            </li>
          ) : (
            taskCard.subtasks.map((subtask) => {
              const isEditingThis = editingSubtaskId === subtask.id;
              const isAssigningThis = assigningSubtaskId === subtask.id;
              return (
                <li
                  key={subtask.id}
                  className="group relative flex flex-col gap-1 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    {isEditingThis ? (
                      <form
                        onSubmit={(event) => {
                          event.preventDefault();
                          commitEditSubtask(subtask.id);
                        }}
                        className="flex min-w-0 flex-1 items-center gap-1.5"
                      >
                        <input
                          type="text"
                          autoFocus
                          maxLength={300}
                          value={draftSubtaskText}
                          onChange={(event) =>
                            setDraftSubtaskText(event.target.value)
                          }
                          onBlur={() => commitEditSubtask(subtask.id)}
                          onKeyDown={(event) => {
                            if (event.key === "Escape") {
                              setEditingSubtaskId(null);
                              setDraftSubtaskText("");
                            }
                          }}
                          aria-label={t("Edit subtask text", "Edit teks sub-task")}
                          className="h-7 min-w-0 flex-1 rounded-md border border-indigo-500 bg-white px-2 text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
                        />
                      </form>
                    ) : (
                      <>
                        <div className="flex min-w-0 flex-1 items-start gap-2">
                          <button
                            type="button"
                            disabled={!isInteractive}
                            onClick={() => handleToggleSubtask(subtask.id)}
                            aria-label={
                              subtask.done
                                ? t(
                                    "Mark subtask as incomplete",
                                    "Tandai sub-task belum selesai",
                                  )
                                : t(
                                    "Mark subtask as done",
                                    "Tandai sub-task selesai",
                                  )
                            }
                            className={`mt-0.5 flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded border transition-colors disabled:cursor-default ${
                              subtask.done
                                ? "border-emerald-600 bg-emerald-600 text-white"
                                : "border-zinc-300 bg-white hover:border-indigo-500"
                            }`}
                          >
                            {subtask.done && <Check className="h-3 w-3" />}
                          </button>
                          <div className="min-w-0 flex-1">
                            <span
                              onClick={() => {
                                if (isInteractive)
                                  handleToggleSubtask(subtask.id);
                              }}
                              onDoubleClick={(event) => {
                                if (!isInteractive) return;
                                event.stopPropagation();
                                startEditSubtask(subtask);
                              }}
                              title={
                                isInteractive
                                  ? t(
                                      "Click to check, double-click to edit",
                                      "Klik untuk centang, klik ganda untuk edit",
                                    )
                                  : undefined
                              }
                              className={`block leading-relaxed break-words ${
                                isInteractive ? "cursor-pointer" : ""
                              } ${
                                subtask.done
                                  ? "text-zinc-400 line-through"
                                  : "text-zinc-700"
                              }`}
                            >
                              {subtask.text}
                            </span>

                            {subtask.assigneeName && (
                              <button
                                type="button"
                                disabled={!isInteractive}
                                onClick={() =>
                                  setAssigningSubtaskId((prev) =>
                                    prev === subtask.id ? null : subtask.id,
                                  )
                                }
                                title={t(
                                  "Change assignee",
                                  "Ubah penanggung jawab",
                                )}
                                className="mt-1 inline-flex max-w-[160px] cursor-pointer items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-700 transition-colors hover:bg-indigo-100 disabled:cursor-default"
                              >
                                <span className="truncate">
                                  @{subtask.assigneeName}
                                </span>
                              </button>
                            )}
                          </div>
                        </div>

                        {isInteractive && (
                          <div
                            className={`mt-0.5 flex shrink-0 items-center gap-0.5 transition-opacity ${
                              isSelected || isAssigningThis
                                ? "opacity-75 hover:opacity-100"
                                : "opacity-0 group-hover:opacity-100"
                            }`}
                          >
                            {members.length > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setAssigningSubtaskId((prev) =>
                                    prev === subtask.id ? null : subtask.id,
                                  )
                                }
                                aria-label={t(
                                  "Assign member",
                                  "Pilih penanggung jawab",
                                )}
                                title={t(
                                  "Assign member",
                                  "Pilih penanggung jawab",
                                )}
                                className={`flex h-4 w-4 cursor-pointer items-center justify-center rounded ${
                                  subtask.assigneeName || isAssigningThis
                                    ? "text-indigo-600"
                                    : "text-zinc-400 hover:text-indigo-600"
                                }`}
                              >
                                <UserPlus className="h-2.5 w-2.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => startEditSubtask(subtask)}
                              aria-label={t("Edit subtask", "Edit sub-task")}
                              title={t("Edit subtask", "Edit sub-task")}
                              className="flex h-4 w-4 cursor-pointer items-center justify-center rounded text-zinc-400 hover:text-indigo-600"
                            >
                              <Pencil className="h-2.5 w-2.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveSubtask(subtask.id)}
                              aria-label={t("Delete subtask", "Hapus sub-task")}
                              title={t("Delete subtask", "Hapus sub-task")}
                              className="flex h-4 w-4 cursor-pointer items-center justify-center rounded text-zinc-400 hover:text-red-600"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {/* Inline Member Assignee Picker */}
                  {isAssigningThis && isInteractive && (
                    <div className="ml-6 flex flex-wrap items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 p-1.5">
                      {members.map((member) => {
                        const isAssigned = subtask.assigneeName === member.name;
                        return (
                          <button
                            key={member.userId}
                            type="button"
                            onClick={() =>
                              handleAssignSubtask(
                                subtask.id,
                                isAssigned ? null : member.name,
                              )
                            }
                            className={`max-w-[120px] cursor-pointer truncate rounded-md px-2 py-0.5 text-[10px] font-medium transition-colors ${
                              isAssigned
                                ? "bg-indigo-600 text-white"
                                : "bg-white text-zinc-700 ring-1 ring-zinc-200 hover:bg-indigo-50 hover:text-indigo-700"
                            }`}
                          >
                            {member.name}
                          </button>
                        );
                      })}
                      {subtask.assigneeName && (
                        <button
                          type="button"
                          onClick={() => handleAssignSubtask(subtask.id, null)}
                          className="cursor-pointer rounded-md px-1.5 py-0.5 text-[10px] font-medium text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-800"
                        >
                          {t("Unassign", "Hapus PJ")}
                        </button>
                      )}
                    </div>
                  )}
                </li>
              );
            })
          )}
        </ul>

        {/* Inline Add Subtask when selected */}
        {isSelected && isInteractive && taskCard.subtasks.length < MAX_TASK_SUBTASKS && (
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
              placeholder={t("Add subtask...", "Tambah sub-task...")}
              className="h-8 min-w-0 flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-600 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={!newSubtaskText.trim()}
              aria-label={t("Add subtask", "Tambah sub-task")}
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-zinc-900 text-white transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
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
            {SOURCE_LABELS[taskCard.sourceType][locale]}
          </span>

          {isInteractive && (
            <div className="flex items-center gap-1">
              {!confirmingDelete && !isEditingMeta && (
                <button
                  type="button"
                  onClick={openMetaEditor}
                  title={t(
                    "Edit title, course, & deadline",
                    "Edit judul, mata kuliah, & deadline",
                  )}
                  aria-label={t("Edit task details", "Edit detail tugas")}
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
                    {t("Delete", "Hapus")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    className="h-7 cursor-pointer rounded-md px-2 text-[11px] font-medium text-zinc-600 hover:bg-zinc-100"
                  >
                    {t("Cancel", "Batal")}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  title={t("Delete task card", "Hapus kartu tugas")}
                  aria-label={t("Delete task card", "Hapus kartu tugas")}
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
