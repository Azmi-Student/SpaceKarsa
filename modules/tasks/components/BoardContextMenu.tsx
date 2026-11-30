"use client";

import {
  CheckCheck,
  Copy,
  Crosshair,
  LayoutTemplate,
  ListChecks,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Wand2,
} from "lucide-react";
import type { TaskStatus } from "@/generated/prisma/client";
import { useI18n } from "@/lib/i18n/context";
import type { TaskPatchPayload } from "../hooks/useTaskCards";
import {
  deriveStatusFromSubtasks,
  getTaskStatusLabel,
  TASK_STATUS_META,
  TASK_STATUS_ORDER,
} from "../tasks.presenter";
import type { TaskCardItem } from "../tasks.schema";

export interface BoardContextMenuProps {
  x: number;
  y: number;
  readOnly: boolean;
  contextCard: TaskCardItem | null;
  columnStatus: TaskStatus | null;
  hasActiveFilter: boolean;
  onEditCard: (cardId: string) => void;
  onUpdateTask: (taskId: string, patch: TaskPatchPayload) => void;
  onFocusCardInCanvas: (taskId: string) => void;
  onDuplicateTask: (card: TaskCardItem) => Promise<void>;
  onDeleteTask: (taskId: string) => void;
  onQuickAddInColumn: (status: TaskStatus) => void;
  onOpenManualTask: () => void;
  onOpenKarsaAi: () => void;
  onOpenTemplateMenu: () => void;
  onResetFilters: () => void;
  onClose: () => void;
}

export function BoardContextMenu({
  x,
  y,
  readOnly,
  contextCard,
  columnStatus,
  hasActiveFilter,
  onEditCard,
  onUpdateTask,
  onFocusCardInCanvas,
  onDuplicateTask,
  onDeleteTask,
  onQuickAddInColumn,
  onOpenManualTask,
  onOpenKarsaAi,
  onOpenTemplateMenu,
  onResetFilters,
  onClose,
}: BoardContextMenuProps) {
  const { locale, t } = useI18n();

  return (
    <div
      role="menu"
      aria-label={t("Board context menu", "Menu konteks board")}
      onPointerDown={(event) => event.stopPropagation()}
      onContextMenu={(event) => event.preventDefault()}
      style={{ left: x, top: y }}
      className="animate-modal-in absolute z-40 w-60 rounded-xl border border-zinc-200 bg-white/97 p-1.5 text-xs shadow-lg backdrop-blur-xs"
    >
      {contextCard ? (
        <>
          <div className="truncate px-2.5 py-1 text-[11px] font-semibold text-zinc-400">
            {contextCard.title}
          </div>

          {!readOnly && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onEditCard(contextCard.id);
                onClose();
              }}
              className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
            >
              <Pencil className="h-3.5 w-3.5 text-zinc-500" />
              <span>{t("Edit task details", "Edit detail tugas")}</span>
            </button>
          )}

          {!readOnly && (
            <>
              <div className="my-1 h-px bg-zinc-100" />
              <p className="px-2.5 py-0.5 text-[10px] font-medium text-zinc-400">
                {t("Move column", "Pindah kolom")}
              </p>
              {TASK_STATUS_ORDER.filter((opt) => opt !== contextCard.status).map(
                (targetStatus) => (
                  <button
                    key={targetStatus}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onUpdateTask(contextCard.id, { status: targetStatus });
                      onClose();
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${TASK_STATUS_META[targetStatus].dotClass}`}
                    />
                    <span>
                      {t("Move to", "Pindah ke")}{" "}
                      {getTaskStatusLabel(targetStatus, locale)}
                    </span>
                  </button>
                ),
              )}
            </>
          )}

          {!readOnly && contextCard.subtasks.length > 0 && (
            <>
              <div className="my-1 h-px bg-zinc-100" />
              {(() => {
                const allDone = contextCard.subtasks.every((s) => s.done);
                return (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      const nextSubtasks = contextCard.subtasks.map((sub) => ({
                        ...sub,
                        done: !allDone,
                      }));
                      const nextStatus = deriveStatusFromSubtasks(
                        nextSubtasks,
                        contextCard.status,
                      );
                      onUpdateTask(contextCard.id, {
                        subtasks: nextSubtasks,
                        status: nextStatus,
                      });
                      onClose();
                    }}
                    className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
                  >
                    <CheckCheck className="h-3.5 w-3.5 text-emerald-600" />
                    <span>
                      {allDone
                        ? t("Reset all checklists", "Reset semua checklist")
                        : t(
                            "Mark all checklists done",
                            "Tandai semua checklist selesai",
                          )}
                    </span>
                  </button>
                );
              })()}
            </>
          )}

          <div className="my-1 h-px bg-zinc-100" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onFocusCardInCanvas(contextCard.id);
              onClose();
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          >
            <Crosshair className="h-3.5 w-3.5 text-indigo-600" />
            <span>{t("Locate on Canvas", "Lihat posisi di Kanvas")}</span>
          </button>

          {!readOnly && (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  void onDuplicateTask(contextCard);
                  onClose();
                }}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
              >
                <Copy className="h-3.5 w-3.5 text-zinc-500" />
                <span>{t("Duplicate card", "Duplikat kartu")}</span>
              </button>

              <div className="my-1 h-px bg-zinc-100" />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onDeleteTask(contextCard.id);
                  onClose();
                }}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium text-red-600 transition-colors hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{t("Delete card", "Hapus kartu")}</span>
              </button>
            </>
          )}
        </>
      ) : (
        <>
          {columnStatus && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onQuickAddInColumn(columnStatus);
                onClose();
              }}
              className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
            >
              <Plus className="h-3.5 w-3.5 text-indigo-600" />
              <span>
                {t("Add task in", "Tambah tugas di")}{" "}
                {getTaskStatusLabel(columnStatus, locale)}
              </span>
            </button>
          )}

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onOpenManualTask();
              onClose();
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          >
            <ListChecks className="h-3.5 w-3.5 text-zinc-500" />
            <span>{t("Add Manual Task", "Tambah Task Manual")}</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onOpenKarsaAi();
              onClose();
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium text-indigo-700 transition-colors hover:bg-indigo-50"
          >
            <Wand2 className="h-3.5 w-3.5 text-indigo-600" />
            <span>{t("Generate via Karsa AI", "Buat tugas via Karsa AI")}</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onOpenTemplateMenu();
              onClose();
            }}
            className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          >
            <LayoutTemplate className="h-3.5 w-3.5 text-zinc-500" />
            <span>{t("Insert Board Template", "Sisipkan Template Board")}</span>
          </button>

          {hasActiveFilter && (
            <>
              <div className="my-1 h-px bg-zinc-100" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onResetFilters();
                  onClose();
                }}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
              >
                <RotateCcw className="h-3.5 w-3.5 text-zinc-500" />
                <span>{t("Reset all filters", "Reset semua filter")}</span>
              </button>
            </>
          )}
        </>
      )}
    </div>
  );
}
