"use client";

import {
  Calendar,
  Check,
  Copy,
  Crosshair,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { useState, type DragEvent, type FormEvent } from "react";
import type { TaskStatus } from "@/generated/prisma/client";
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
  TASK_STATUS_ORDER,
  toDatetimeLocalValue,
  toggleSubtaskItem,
} from "../tasks.presenter";
import type { TaskCardItem, TaskSubtask } from "../tasks.schema";

interface BoardTaskCardMetaFormProps {
  card: TaskCardItem;
  onSave: (patch: TaskPatchPayload) => void;
  onCancel: () => void;
}

function BoardTaskCardMetaForm({
  card,
  onSave,
  onCancel,
}: BoardTaskCardMetaFormProps) {
  const { t } = useI18n();
  const [draftTitle, setDraftTitle] = useState(card.title);
  const [draftCourseTag, setDraftCourseTag] = useState(card.courseTag ?? "");
  const [draftDeadline, setDraftDeadline] = useState(
    toDatetimeLocalValue(card.deadline),
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedTitle = draftTitle.trim();
    if (!trimmedTitle) return;

    const trimmedTag = draftCourseTag.trim();
    const nextDeadline = draftDeadline
      ? new Date(draftDeadline).toISOString()
      : null;

    onSave({
      title: trimmedTitle,
      courseTag: trimmedTag.length > 0 ? trimmedTag : null,
      deadline: nextDeadline,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2.5">
      <div>
        <label className="mb-1 block text-[11px] font-medium text-zinc-500">
          {t("Task title", "Judul tugas")}
        </label>
        <input
          type="text"
          autoFocus
          maxLength={160}
          value={draftTitle}
          onChange={(event) => setDraftTitle(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") onCancel();
          }}
          placeholder={t("Task title...", "Judul tugas...")}
          className="h-8 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium text-zinc-900 focus:border-indigo-600 focus:bg-white focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-[11px] font-medium text-zinc-500">
            {t("Course / Tag", "Mata kuliah / Tag")}
          </label>
          <input
            type="text"
            maxLength={60}
            value={draftCourseTag}
            onChange={(event) => setDraftCourseTag(event.target.value)}
            placeholder={t("e.g. Database Systems", "Mis. Basis Data")}
            className="h-8 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs text-zinc-900 focus:border-indigo-600 focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium text-zinc-500">
            {t("Deadline", "Tenggat waktu")}
          </label>
          <div className="flex items-center gap-1">
            <input
              type="datetime-local"
              value={draftDeadline}
              onChange={(event) => setDraftDeadline(event.target.value)}
              className="h-8 min-w-0 flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2 text-[11px] text-zinc-900 focus:border-indigo-600 focus:bg-white focus:outline-none"
            />
            {draftDeadline && (
              <button
                type="button"
                onClick={() => setDraftDeadline("")}
                title={t("Clear deadline", "Hapus deadline")}
                aria-label={t("Clear deadline", "Hapus deadline")}
                className="flex h-8 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-1.5 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="h-7 cursor-pointer rounded-md px-2.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100"
        >
          {t("Cancel", "Batal")}
        </button>
        <button
          type="submit"
          disabled={!draftTitle.trim()}
          className="h-7 cursor-pointer rounded-md bg-indigo-600 px-3 text-xs font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {t("Save", "Simpan")}
        </button>
      </div>
    </form>
  );
}

export interface BoardTaskCardProps {
  card: TaskCardItem;
  members: WorkspaceMemberSummary[];
  readOnly: boolean;
  isDragging: boolean;
  isEditingMeta: boolean;
  onStartEditMeta: () => void;
  onCancelEditMeta: () => void;
  onDragStart: (event: DragEvent<HTMLElement>, cardId: string) => void;
  onDragEnd: () => void;
  onUpdate: (patch: TaskPatchPayload) => void;
  onDuplicate: () => Promise<void>;
  onFocusInCanvas: () => void;
  onDelete: () => void;
}

export function BoardTaskCard({
  card,
  members,
  readOnly,
  isDragging,
  isEditingMeta,
  onStartEditMeta,
  onCancelEditMeta,
  onDragStart,
  onDragEnd,
  onUpdate,
  onDuplicate,
  onFocusInCanvas,
  onDelete,
}: BoardTaskCardProps) {
  const { locale, t } = useI18n();
  const [newSubtaskText, setNewSubtaskText] = useState("");
  const [editingSubtaskId, setEditingSubtaskId] = useState<string | null>(null);
  const [draftSubtaskText, setDraftSubtaskText] = useState("");
  const [assigningSubtaskId, setAssigningSubtaskId] = useState<string | null>(
    null,
  );
  const [isDuplicating, setIsDuplicating] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const completed = card.subtasks.filter((s) => s.done).length;
  const total = card.subtasks.length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const isDone = card.status === "done";
  const deadlineMeta = card.deadline
    ? getDeadlineBadgeMeta(card.deadline, isDone, locale)
    : null;

  const isInlineInputActive =
    isEditingMeta ||
    editingSubtaskId !== null ||
    assigningSubtaskId !== null ||
    newSubtaskText.length > 0;

  function openMetaEditor() {
    if (readOnly) return;
    setConfirmingDelete(false);
    onStartEditMeta();
  }

  function handleToggleSubtask(subtaskId: string) {
    if (readOnly) return;
    onUpdate(toggleSubtaskItem(card.subtasks, subtaskId, card.status));
  }

  function handleAddSubtask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (readOnly) return;
    const next = addSubtaskItem(card.subtasks, newSubtaskText, card.status);
    if (!next) return;
    onUpdate(next);
    setNewSubtaskText("");
  }

  function startEditSubtask(subtask: TaskSubtask) {
    if (readOnly) return;
    setAssigningSubtaskId(null);
    setEditingSubtaskId(subtask.id);
    setDraftSubtaskText(subtask.text);
  }

  function commitEditSubtask(subtaskId: string) {
    const nextSubtasks = renameSubtaskItem(
      card.subtasks,
      subtaskId,
      draftSubtaskText,
    );
    setEditingSubtaskId(null);
    setDraftSubtaskText("");
    if (nextSubtasks) {
      onUpdate({ subtasks: nextSubtasks });
    }
  }

  function handleRemoveSubtask(subtaskId: string) {
    if (readOnly) return;
    onUpdate(removeSubtaskItem(card.subtasks, subtaskId, card.status));
    if (editingSubtaskId === subtaskId) {
      setEditingSubtaskId(null);
      setDraftSubtaskText("");
    }
    if (assigningSubtaskId === subtaskId) {
      setAssigningSubtaskId(null);
    }
  }

  function handleAssignSubtask(subtaskId: string, assigneeName: string | null) {
    if (readOnly) return;
    onUpdate({
      subtasks: assignSubtaskItem(card.subtasks, subtaskId, assigneeName),
    });
    setAssigningSubtaskId(null);
  }

  async function handleDuplicateClick() {
    if (readOnly || isDuplicating) return;
    setIsDuplicating(true);
    try {
      await onDuplicate();
    } finally {
      setIsDuplicating(false);
    }
  }

  return (
    <article
      data-board-card-id={card.id}
      draggable={!readOnly && !isInlineInputActive}
      onDragStart={(event) => onDragStart(event, card.id)}
      onDragEnd={onDragEnd}
      className={`rounded-xl border border-zinc-200 bg-white p-3.5 shadow-2xs transition-all hover:border-zinc-300 ${
        readOnly || isInlineInputActive
          ? ""
          : isDragging
            ? "scale-[0.98] opacity-50"
            : "cursor-grab active:cursor-grabbing"
      }`}
    >
      {isEditingMeta ? (
        <BoardTaskCardMetaForm
          card={card}
          onSave={(patch) => {
            onUpdate(patch);
            onCancelEditMeta();
          }}
          onCancel={onCancelEditMeta}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            {card.courseTag ? (
              <span className="max-w-[160px] truncate rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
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

          <div className="mt-2 flex items-start justify-between gap-2">
            <h4
              onDoubleClick={openMetaEditor}
              title={
                readOnly
                  ? card.title
                  : t(
                      "Double-click to edit details",
                      "Klik dua kali untuk edit detail",
                    )
              }
              className={`min-w-0 flex-1 text-sm leading-snug font-semibold break-words ${
                isDone ? "text-zinc-400 line-through" : "text-zinc-900"
              }`}
            >
              {card.title}
            </h4>

            {!readOnly && (
              <button
                type="button"
                onClick={openMetaEditor}
                title={t(
                  "Edit title, course, & deadline",
                  "Edit judul, mata kuliah, & deadline",
                )}
                aria-label={t("Edit task details", "Edit detail tugas")}
                className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
              >
                <Pencil className="h-3 w-3" />
              </button>
            )}
          </div>
        </>
      )}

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

      {card.subtasks.length > 0 && (
        <ul className="mt-3 space-y-1.5 border-t border-zinc-100 pt-2.5">
          {card.subtasks.map((subtask) => {
            const isEditingSub = editingSubtaskId === subtask.id;
            const isAssigningSub = assigningSubtaskId === subtask.id;

            return (
              <li key={subtask.id} className="group/sub space-y-1.5 text-xs">
                <div className="flex items-start gap-2">
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() => handleToggleSubtask(subtask.id)}
                    aria-label={
                      subtask.done
                        ? t("Mark incomplete", "Tandai belum selesai")
                        : t("Mark done", "Tandai selesai")
                    }
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                      readOnly ? "cursor-default" : "cursor-pointer"
                    } ${
                      subtask.done
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-zinc-300 bg-white hover:border-indigo-500"
                    }`}
                  >
                    {subtask.done && <Check className="h-3 w-3" />}
                  </button>

                  {isEditingSub ? (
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
                        if (event.key === "Enter") {
                          event.preventDefault();
                          commitEditSubtask(subtask.id);
                        } else if (event.key === "Escape") {
                          setEditingSubtaskId(null);
                          setDraftSubtaskText("");
                        }
                      }}
                      className="min-w-0 flex-1 rounded border border-indigo-400 bg-white px-1.5 py-0.5 text-xs text-zinc-900 focus:outline-none"
                    />
                  ) : (
                    <div className="min-w-0 flex-1">
                      <span
                        onClick={() => handleToggleSubtask(subtask.id)}
                        onDoubleClick={(event) => {
                          event.stopPropagation();
                          startEditSubtask(subtask);
                        }}
                        className={`block leading-snug break-words ${
                          readOnly ? "" : "cursor-pointer"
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
                          disabled={readOnly}
                          onClick={() =>
                            setAssigningSubtaskId((prev) =>
                              prev === subtask.id ? null : subtask.id,
                            )
                          }
                          title={
                            readOnly
                              ? subtask.assigneeName
                              : t("Change assignee", "Ubah penanggung jawab")
                          }
                          className={`mt-0.5 inline-block rounded-full bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700 ${
                            readOnly
                              ? "cursor-default"
                              : "cursor-pointer hover:bg-indigo-100"
                          }`}
                        >
                          @{subtask.assigneeName}
                        </button>
                      )}
                    </div>
                  )}

                  {!readOnly && !isEditingSub && (
                    <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover/sub:opacity-100 sm:focus-within:opacity-100">
                      <button
                        type="button"
                        onClick={() =>
                          setAssigningSubtaskId((prev) =>
                            prev === subtask.id ? null : subtask.id,
                          )
                        }
                        title={t("Assign member", "Tugaskan anggota")}
                        aria-label={t(
                          "Assign member to subtask",
                          "Tugaskan anggota ke subtask",
                        )}
                        className={`flex h-5 w-5 cursor-pointer items-center justify-center rounded transition-colors ${
                          isAssigningSub
                            ? "bg-indigo-100 text-indigo-700"
                            : "text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                        }`}
                      >
                        <UserPlus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditSubtask(subtask)}
                        title={t("Edit checklist text", "Edit teks checklist")}
                        aria-label={t("Edit checklist text", "Edit teks checklist")}
                        className="flex h-5 w-5 cursor-pointer items-center justify-center rounded text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveSubtask(subtask.id)}
                        title={t("Delete checklist item", "Hapus checklist")}
                        aria-label={t("Delete checklist item", "Hapus checklist")}
                        className="flex h-5 w-5 cursor-pointer items-center justify-center rounded text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>

                {!readOnly && isAssigningSub && (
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
                          className={`max-w-[130px] cursor-pointer truncate rounded-md px-2 py-0.5 text-[10px] font-medium transition-colors ${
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
          })}
        </ul>
      )}

      {!readOnly && card.subtasks.length < MAX_TASK_SUBTASKS && (
        <form
          onSubmit={handleAddSubtask}
          className="mt-2.5 flex items-center gap-1.5"
        >
          <input
            type="text"
            maxLength={300}
            value={newSubtaskText}
            onChange={(event) => setNewSubtaskText(event.target.value)}
            placeholder={t("+ Add checklist item...", "+ Tambah checklist...")}
            className="h-7 min-w-0 flex-1 rounded-lg border border-zinc-200/80 bg-zinc-50/70 px-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
          {newSubtaskText.trim().length > 0 && (
            <button
              type="submit"
              aria-label={t("Add checklist item", "Tambah checklist")}
              className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-zinc-900 text-white transition-colors hover:bg-zinc-800"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          )}
        </form>
      )}

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-zinc-100 pt-2.5">
        {readOnly ? (
          <span className="rounded-md bg-zinc-100 px-2 py-1 text-[11px] font-medium text-zinc-600">
            {getTaskStatusLabel(card.status, locale)}
          </span>
        ) : (
          <select
            aria-label={t("Move card status", "Pindah status kartu")}
            value={card.status}
            onChange={(event) =>
              onUpdate({ status: event.target.value as TaskStatus })
            }
            className="h-7 cursor-pointer rounded-md border border-zinc-200 bg-zinc-50 px-1.5 text-[11px] font-medium text-zinc-700 focus:border-indigo-500 focus:bg-white focus:outline-none"
          >
            {TASK_STATUS_ORDER.map((opt) => (
              <option key={opt} value={opt}>
                {getTaskStatusLabel(opt, locale)}
              </option>
            ))}
          </select>
        )}

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onFocusInCanvas}
            title={t(
              "Locate this card on the canvas",
              "Buka posisi kartu di kanvas",
            )}
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-zinc-200 bg-white px-2 text-[11px] font-medium text-zinc-600 transition-colors hover:border-indigo-300 hover:text-indigo-700"
          >
            <Crosshair className="h-3 w-3" />
            <span>{t("Canvas", "Kanvas")}</span>
          </button>

          {!readOnly && (
            <button
              type="button"
              disabled={isDuplicating}
              onClick={() => void handleDuplicateClick()}
              title={t("Duplicate task card", "Duplikat kartu tugas")}
              aria-label={t("Duplicate task card", "Duplikat kartu tugas")}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-50"
            >
              {isDuplicating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          )}

          {!readOnly &&
            (confirmingDelete ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmingDelete(false);
                    onDelete();
                  }}
                  className="h-7 cursor-pointer rounded-md bg-red-600 px-2 text-[11px] font-medium text-white hover:bg-red-700"
                >
                  {t("Delete?", "Hapus?")}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  aria-label={t("Cancel delete", "Batal hapus")}
                  className="flex h-7 w-6 cursor-pointer items-center justify-center rounded-md text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                title={t("Delete task card", "Hapus kartu tugas")}
                aria-label={t("Delete task card", "Hapus kartu tugas")}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            ))}
        </div>
      </div>
    </article>
  );
}
