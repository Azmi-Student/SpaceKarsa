"use client";

import {
  LayoutTemplate,
  Loader2,
  Plus,
  Search,
  Wand2,
  X,
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type FormEvent,
  type MouseEvent as ReactMouseEvent,
} from "react";
import type { TaskStatus } from "@/generated/prisma/client";
import { useI18n } from "@/lib/i18n/context";
import type { WorkspaceMemberSummary } from "@/modules/workspaces/workspaces.schema";
import type { TaskPatchPayload } from "../hooks/useTaskCards";
import {
  getTaskStatusLabel,
  TASK_STATUS_META,
  TASK_STATUS_ORDER,
} from "../tasks.presenter";
import type { TaskCardItem } from "../tasks.schema";
import {
  getBoardTemplateList,
  type BoardTemplateId,
} from "../tasks.templates";
import { BoardContextMenu } from "./BoardContextMenu";
import { BoardTaskCard } from "./BoardTaskCard";

type BoardSortMode = "default" | "deadline" | "progress" | "newest";

interface QuickCreateTaskInput {
  title: string;
  status: TaskStatus;
  courseTag?: string | null;
}

interface TaskBoardViewProps {
  taskCards: TaskCardItem[];
  members: WorkspaceMemberSummary[];
  currentUserName: string;
  isKarsaAiOpen: boolean;
  readOnly?: boolean;
  onUpdateTask: (taskId: string, patch: TaskPatchPayload) => void;
  onDeleteTask: (taskId: string) => void;
  onQuickCreateTask: (input: QuickCreateTaskInput) => Promise<boolean>;
  onDuplicateTask: (card: TaskCardItem) => Promise<void>;
  onApplyBoardTemplate: (templateId: BoardTemplateId) => Promise<void>;
  onFocusCardInCanvas: (taskId: string) => void;
  onOpenManualTask: () => void;
  onOpenKarsaAi: () => void;
}

interface ColumnQuickAddProps {
  status: TaskStatus;
  activeCourseTag: string | null;
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onQuickCreate: (input: QuickCreateTaskInput) => Promise<boolean>;
}

function ColumnQuickAdd({
  status,
  activeCourseTag,
  isOpen,
  onOpen,
  onClose,
  onQuickCreate,
}: ColumnQuickAddProps) {
  const { locale, t } = useI18n();
  const [title, setTitle] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const ok = await onQuickCreate({
        title: trimmed,
        status,
        courseTag: activeCourseTag,
      });
      if (ok) {
        setTitle("");
        onClose();
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="mt-3 flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-zinc-300 bg-white/70 text-xs font-medium text-zinc-600 transition-colors hover:border-indigo-300 hover:bg-white hover:text-indigo-700"
      >
        <Plus className="h-3.5 w-3.5" />
        <span>{t("Add task", "Tambah tugas")}</span>
      </button>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 rounded-xl border border-indigo-200 bg-white p-2.5 shadow-2xs"
    >
      <input
        type="text"
        autoFocus
        maxLength={160}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setTitle("");
            onClose();
          }
        }}
        placeholder={t(
          `Task title in ${getTaskStatusLabel(status, locale)}...`,
          `Judul tugas di ${getTaskStatusLabel(status, locale)}...`,
        )}
        className="h-8 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-600 focus:bg-white focus:outline-none"
      />
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="truncate text-[10px] text-zinc-400">
          {activeCourseTag
            ? `Tag: ${activeCourseTag}`
            : t("Press Enter to save", "Enter untuk simpan")}
        </span>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setTitle("");
              onClose();
            }}
            className="h-7 cursor-pointer rounded-md px-2 text-xs font-medium text-zinc-500 hover:bg-zinc-100"
          >
            {t("Cancel", "Batal")}
          </button>
          <button
            type="submit"
            disabled={!title.trim() || isSubmitting}
            className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md bg-indigo-600 px-2.5 text-xs font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isSubmitting && <Loader2 className="h-3 w-3 animate-spin" />}
            <span>{t("Add", "Tambah")}</span>
          </button>
        </div>
      </div>
    </form>
  );
}

export function TaskBoardView({
  taskCards,
  members,
  currentUserName,
  isKarsaAiOpen,
  readOnly = false,
  onUpdateTask,
  onDeleteTask,
  onQuickCreateTask,
  onDuplicateTask,
  onApplyBoardTemplate,
  onFocusCardInCanvas,
  onOpenManualTask,
  onOpenKarsaAi,
}: TaskBoardViewProps) {
  const { locale, t } = useI18n();
  const boardTemplates = useMemo(() => getBoardTemplateList(locale), [locale]);
  const boardContainerRef = useRef<HTMLDivElement | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<TaskStatus | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCourse, setSelectedCourse] = useState<string>("all");
  const [selectedAssignee, setSelectedAssignee] = useState<string>("all");
  const [sortMode, setSortMode] = useState<BoardSortMode>("default");
  const [isTemplateMenuOpen, setIsTemplateMenuOpen] = useState(false);
  const [applyingTemplateId, setApplyingTemplateId] =
    useState<BoardTemplateId | null>(null);
  const [editingMetaCardId, setEditingMetaCardId] = useState<string | null>(
    null,
  );
  const [quickAddColumn, setQuickAddColumn] = useState<TaskStatus | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    cardId: string | null;
    columnStatus: TaskStatus | null;
  } | null>(null);

  useEffect(() => {
    if (!contextMenu) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setContextMenu(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [contextMenu]);

  function resetAllFilters() {
    setSearchQuery("");
    setSelectedCourse("all");
    setSelectedAssignee("all");
  }

  function handleBoardContextMenu(event: ReactMouseEvent<HTMLDivElement>) {
    if (
      event.target instanceof HTMLElement &&
      (event.target.tagName === "INPUT" ||
        event.target.tagName === "TEXTAREA" ||
        event.target.tagName === "SELECT" ||
        event.target.isContentEditable)
    ) {
      return;
    }

    const container = boardContainerRef.current;
    if (!container) return;
    event.preventDefault();

    const targetEl = event.target instanceof Element ? event.target : null;
    const cardEl = targetEl?.closest<HTMLElement>("[data-board-card-id]");
    const colEl = targetEl?.closest<HTMLElement>("[data-board-column-status]");

    const cardId = cardEl?.dataset.boardCardId ?? null;
    const rawCol = colEl?.dataset.boardColumnStatus;
    const columnStatus: TaskStatus | null =
      rawCol === "todo" || rawCol === "in_progress" || rawCol === "done"
        ? rawCol
        : null;

    if (readOnly && !cardId) {
      setContextMenu(null);
      return;
    }

    const rect = container.getBoundingClientRect();
    const localX = event.clientX - rect.left;
    const localY = event.clientY - rect.top;
    const menuW = 240;
    const menuH = cardId ? (readOnly ? 96 : 320) : 230;
    const clampedX = Math.max(8, Math.min(localX, rect.width - menuW - 8));
    const clampedY = Math.max(8, Math.min(localY, rect.height - menuH - 8));

    setIsTemplateMenuOpen(false);
    setContextMenu({ x: clampedX, y: clampedY, cardId, columnStatus });
  }

  async function handleSelectBoardTemplate(templateId: BoardTemplateId) {
    if (readOnly || applyingTemplateId) return;
    setApplyingTemplateId(templateId);
    setIsTemplateMenuOpen(false);
    try {
      await onApplyBoardTemplate(templateId);
    } finally {
      setApplyingTemplateId(null);
    }
  }

  const courseTags = useMemo(() => {
    const tags = new Set<string>();
    for (const card of taskCards) {
      if (card.courseTag?.trim()) tags.add(card.courseTag.trim());
    }
    return Array.from(tags).sort((a, b) => a.localeCompare(b, "id"));
  }, [taskCards]);

  const assigneeOptions = useMemo(() => {
    const names = new Set<string>();
    for (const member of members) {
      if (member.name.trim()) names.add(member.name.trim());
    }
    for (const card of taskCards) {
      for (const sub of card.subtasks) {
        if (sub.assigneeName?.trim()) names.add(sub.assigneeName.trim());
      }
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b, "id"));
  }, [members, taskCards]);

  const activeCourse =
    selectedCourse !== "all" && courseTags.includes(selectedCourse)
      ? selectedCourse
      : "all";

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredCards = useMemo(() => {
    const list = taskCards.filter((card) => {
      if (activeCourse !== "all" && card.courseTag?.trim() !== activeCourse) {
        return false;
      }

      if (selectedAssignee === "mine") {
        const hasMine = card.subtasks.some(
          (sub) => sub.assigneeName?.trim() === currentUserName.trim(),
        );
        if (!hasMine) return false;
      } else if (selectedAssignee === "unassigned") {
        const hasAnyAssignee = card.subtasks.some((sub) =>
          Boolean(sub.assigneeName?.trim()),
        );
        if (hasAnyAssignee) return false;
      } else if (selectedAssignee !== "all") {
        const hasTarget = card.subtasks.some(
          (sub) => sub.assigneeName?.trim() === selectedAssignee,
        );
        if (!hasTarget) return false;
      }

      if (normalizedQuery) {
        const inTitle = card.title.toLowerCase().includes(normalizedQuery);
        const inTag =
          card.courseTag?.toLowerCase().includes(normalizedQuery) ?? false;
        const inSubtask = card.subtasks.some(
          (sub) =>
            sub.text.toLowerCase().includes(normalizedQuery) ||
            (sub.assigneeName?.toLowerCase().includes(normalizedQuery) ??
              false),
        );
        if (!inTitle && !inTag && !inSubtask) return false;
      }

      return true;
    });

    if (sortMode === "default") return list;

    return [...list].sort((a, b) => {
      if (sortMode === "deadline") {
        const timeA = a.deadline ? new Date(a.deadline).getTime() : Infinity;
        const timeB = b.deadline ? new Date(b.deadline).getTime() : Infinity;
        return timeA - timeB;
      }
      if (sortMode === "progress") {
        const pctA =
          a.subtasks.length > 0
            ? a.subtasks.filter((s) => s.done).length / a.subtasks.length
            : a.status === "done"
              ? 1
              : 0;
        const pctB =
          b.subtasks.length > 0
            ? b.subtasks.filter((s) => s.done).length / b.subtasks.length
            : b.status === "done"
              ? 1
              : 0;
        return pctA - pctB;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [
    activeCourse,
    currentUserName,
    normalizedQuery,
    selectedAssignee,
    sortMode,
    taskCards,
  ]);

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
  const totalSubtasks = filteredCards.reduce(
    (acc, card) => acc + card.subtasks.length,
    0,
  );
  const doneSubtasks = filteredCards.reduce(
    (acc, card) => acc + card.subtasks.filter((s) => s.done).length,
    0,
  );
  const overallChecklistPct =
    totalSubtasks > 0 ? Math.round((doneSubtasks / totalSubtasks) * 100) : null;

  const hasActiveFilter =
    normalizedQuery.length > 0 ||
    activeCourse !== "all" ||
    selectedAssignee !== "all";

  function handleDragStart(event: DragEvent<HTMLElement>, cardId: string) {
    if (readOnly) return;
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
    if (readOnly) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (dragOverColumn !== status) setDragOverColumn(status);
  }

  function handleColumnDrop(event: DragEvent<HTMLElement>, status: TaskStatus) {
    if (readOnly) return;
    event.preventDefault();
    const cardId = draggingId || event.dataTransfer.getData("text/plain");
    setDraggingId(null);
    setDragOverColumn(null);
    if (!cardId) return;

    const target = taskCards.find((card) => card.id === cardId);
    if (!target || target.status === status) return;
    onUpdateTask(cardId, { status });
  }

  const contextCard = contextMenu?.cardId
    ? (taskCards.find((item) => item.id === contextMenu.cardId) ?? null)
    : null;

  return (
    <div
      ref={boardContainerRef}
      onContextMenu={handleBoardContextMenu}
      onPointerDown={() => {
        if (contextMenu) setContextMenu(null);
      }}
      className={`relative flex h-full flex-col overflow-hidden bg-zinc-50 transition-[padding] duration-200 ${
        isKarsaAiOpen ? "sm:pr-[396px]" : ""
      }`}
    >
      {/* Board Sub-header */}
      <div className="space-y-2.5 border-b border-zinc-200/80 bg-white px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">
              {t("Group Task Board", "Papan Tugas Kelompok")}
            </h2>
            <p className="text-xs text-zinc-500 tabular-nums">
              {t(
                `${filteredCards.length} ${filteredCards.length === 1 ? "card" : "cards"} · ${doneCount} done`,
                `${filteredCards.length} kartu · ${doneCount} selesai`,
              )}
              {overallChecklistPct !== null
                ? ` · ${overallChecklistPct}% checklist`
                : ""}
              {readOnly ? t(" · View-Only Mode", " · Mode Hanya Lihat") : ""}
            </p>
          </div>

          {!readOnly && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <button
                  type="button"
                  disabled={applyingTemplateId !== null}
                  onClick={() => setIsTemplateMenuOpen((prev) => !prev)}
                  aria-expanded={isTemplateMenuOpen}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {applyingTemplateId ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
                  ) : (
                    <LayoutTemplate className="h-3.5 w-3.5 text-zinc-500" />
                  )}
                  <span>{t("Templates", "Template")}</span>
                </button>

                {isTemplateMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-20"
                      onClick={() => setIsTemplateMenuOpen(false)}
                      aria-hidden="true"
                    />
                    <div className="animate-modal-in absolute top-full right-0 z-30 mt-1.5 w-72 rounded-xl border border-zinc-200 bg-white p-2 shadow-md">
                      <p className="px-2 py-1 text-[11px] font-semibold text-zinc-500">
                        {t("Insert Board Template", "Sisipkan Template Board")}
                      </p>
                      <div className="mt-1 space-y-1">
                        {boardTemplates.map((tpl) => (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() =>
                              void handleSelectBoardTemplate(tpl.id)
                            }
                            className="flex w-full cursor-pointer items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-zinc-50"
                          >
                            <span className="min-w-0">
                              <span className="block text-xs font-semibold text-zinc-900">
                                {tpl.title}
                              </span>
                              <span className="mt-0.5 block text-[11px] leading-snug text-zinc-500">
                                {tpl.description}
                              </span>
                            </span>
                            <span className="shrink-0 rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-600 tabular-nums">
                              {t(`${tpl.cardCount} cards`, `${tpl.cardCount} kartu`)}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={onOpenKarsaAi}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100"
              >
                <Wand2 className="h-3.5 w-3.5" />
                <span>{t("Generate with Karsa AI", "Buat via Karsa AI")}</span>
              </button>
              <button
                type="button"
                onClick={onOpenManualTask}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-medium text-white transition-colors hover:bg-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t("Manual Task", "Task Manual")}</span>
              </button>
            </div>
          )}
        </div>

        {/* Search, Assignee, Sort & Course Tag Filters */}
        {taskCards.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[180px] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder={t(
                  "Search tasks or checklists...",
                  "Cari tugas atau checklist...",
                )}
                aria-label={t("Search tasks on board", "Cari tugas di board")}
                className="h-8 w-full rounded-lg border border-zinc-200 bg-zinc-50 pr-7 pl-8 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label={t("Clear search", "Hapus pencarian")}
                  className="absolute top-1/2 right-1.5 flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-700"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <select
              aria-label={t("Filter by assignee", "Filter penanggung jawab")}
              value={selectedAssignee}
              onChange={(event) => setSelectedAssignee(event.target.value)}
              className="h-8 cursor-pointer rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="all">{t("All members", "Semua anggota")}</option>
              <option value="mine">{t("My tasks", "Tugas saya")}</option>
              <option value="unassigned">
                {t("Unassigned", "Belum ada PJ")}
              </option>
              {assigneeOptions.map((name) => (
                <option key={name} value={name}>
                  @{name}
                </option>
              ))}
            </select>

            <select
              aria-label={t("Sort task cards", "Urutkan kartu tugas")}
              value={sortMode}
              onChange={(event) =>
                setSortMode(event.target.value as BoardSortMode)
              }
              className="h-8 cursor-pointer rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 focus:border-indigo-500 focus:outline-none"
            >
              <option value="default">
                {t("Default order", "Urutan default")}
              </option>
              <option value="deadline">
                {t("Soonest deadline", "Deadline terdekat")}
              </option>
              <option value="progress">
                {t("Lowest progress", "Progres terendah")}
              </option>
              <option value="newest">
                {t("Newest first", "Terbaru dibuat")}
              </option>
            </select>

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
                  {t("All", "Semua")}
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

            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="h-7 cursor-pointer rounded-md px-2 text-xs font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800"
              >
                {t("Reset filters", "Reset filter")}
              </button>
            )}
          </div>
        )}
      </div>

      {/* 3-Column Kanban Grid */}
      <div
        onScroll={() => {
          if (contextMenu) setContextMenu(null);
        }}
        className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6"
      >
        {taskCards.length === 0 ? (
          <div className="mx-auto mt-6 max-w-2xl space-y-6 sm:mt-10">
            <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-6 text-center sm:p-8">
              <h3 className="text-sm font-semibold text-zinc-900">
                {t(
                  "No task cards in this workspace yet",
                  "Belum ada kartu tugas di ruang kerja ini",
                )}
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-zinc-500">
                {t("Create a manual card, ask ", "Buat kartu manual, minta ")}
                <span className="font-medium text-zinc-700">Karsa AI</span>
                {t(
                  " to break down prompts & documents, or pick a quick starter template below.",
                  " memecah soal & dokumen, atau pilih template cepat di bawah.",
                )}
              </p>
              {!readOnly && (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenKarsaAi}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-medium text-white transition-colors hover:bg-indigo-700"
                  >
                    <Wand2 className="h-3.5 w-3.5" />
                    <span>{t("Open Karsa AI", "Buka Karsa AI")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenManualTask}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{t("Add Manual Task", "Tambah Manual")}</span>
                  </button>
                </div>
              )}
            </div>

            {!readOnly && (
              <div>
                <p className="mb-2.5 text-xs font-medium text-zinc-500">
                  {t(
                    "Or get started quickly with a board template",
                    "Atau mulai cepat dari template board",
                  )}
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {boardTemplates.map((tpl) => {
                    const isApplying = applyingTemplateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        disabled={applyingTemplateId !== null}
                        onClick={() => void handleSelectBoardTemplate(tpl.id)}
                        className="group flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-3.5 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50/30 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-900 group-hover:text-indigo-700">
                            {isApplying && (
                              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-indigo-600" />
                            )}
                            <span className="truncate">{tpl.title}</span>
                          </span>
                          <span className="mt-1 block text-[11px] leading-snug text-zinc-500">
                            {tpl.description}
                          </span>
                        </span>
                        <span className="shrink-0 rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-600 tabular-nums">
                          {t(`${tpl.cardCount} cards`, `${tpl.cardCount} kartu`)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : filteredCards.length === 0 ? (
          <div className="mx-auto mt-12 max-w-md rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center">
            <h3 className="text-sm font-semibold text-zinc-900">
              {t(
                "No tasks match your current filters",
                "Tidak ada tugas yang cocok dengan filter",
              )}
            </h3>
            <p className="mt-1 text-xs text-zinc-500">
              {t(
                "Try another search query or reset member and course filters.",
                "Coba ubah kata kunci pencarian atau reset filter anggota dan mata kuliah.",
              )}
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-4 inline-flex h-8 cursor-pointer items-center rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              {t("Reset all filters", "Reset semua filter")}
            </button>
          </div>
        ) : (
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 md:grid-cols-3">
            {columns.map(({ status, meta, cards }) => {
              const isDropTarget = dragOverColumn === status;
              const colLabel = getTaskStatusLabel(status, locale);
              return (
                <section
                  key={status}
                  data-board-column-status={status}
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
                  <div className="mb-3 flex items-center justify-between px-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full ${meta.dotClass}`}
                      />
                      <h3 className="text-xs font-semibold text-zinc-800">
                        {colLabel}
                      </h3>
                    </div>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-600 ring-1 ring-zinc-200/80 tabular-nums">
                      {cards.length}
                    </span>
                  </div>

                  <div className="flex-1 space-y-2.5">
                    {cards.length === 0 ? (
                      <div className="flex h-24 items-center justify-center rounded-xl border border-dashed border-zinc-200/90 px-3 text-center text-xs text-zinc-400">
                        {t(
                          `Drop a card here to move it to ${colLabel}`,
                          `Lepas kartu di sini untuk memindahkan ke ${colLabel}`,
                        )}
                      </div>
                    ) : (
                      cards.map((card) => (
                        <BoardTaskCard
                          key={card.id}
                          card={card}
                          members={members}
                          readOnly={readOnly}
                          isDragging={draggingId === card.id}
                          isEditingMeta={editingMetaCardId === card.id}
                          onStartEditMeta={() => setEditingMetaCardId(card.id)}
                          onCancelEditMeta={() =>
                            setEditingMetaCardId((prev) =>
                              prev === card.id ? null : prev,
                            )
                          }
                          onDragStart={handleDragStart}
                          onDragEnd={handleDragEnd}
                          onUpdate={(patch) => onUpdateTask(card.id, patch)}
                          onDuplicate={() => onDuplicateTask(card)}
                          onFocusInCanvas={() => onFocusCardInCanvas(card.id)}
                          onDelete={() => onDeleteTask(card.id)}
                        />
                      ))
                    )}
                  </div>

                  {!readOnly && (
                    <ColumnQuickAdd
                      status={status}
                      activeCourseTag={
                        activeCourse !== "all" ? activeCourse : null
                      }
                      isOpen={quickAddColumn === status}
                      onOpen={() => setQuickAddColumn(status)}
                      onClose={() =>
                        setQuickAddColumn((prev) =>
                          prev === status ? null : prev,
                        )
                      }
                      onQuickCreate={onQuickCreateTask}
                    />
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>

      {contextMenu && (
        <BoardContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          readOnly={readOnly}
          contextCard={contextCard}
          columnStatus={contextMenu.columnStatus}
          hasActiveFilter={hasActiveFilter}
          onEditCard={(cardId) => setEditingMetaCardId(cardId)}
          onUpdateTask={onUpdateTask}
          onFocusCardInCanvas={onFocusCardInCanvas}
          onDuplicateTask={onDuplicateTask}
          onDeleteTask={onDeleteTask}
          onQuickAddInColumn={(status) => setQuickAddColumn(status)}
          onOpenManualTask={onOpenManualTask}
          onOpenKarsaAi={onOpenKarsaAi}
          onOpenTemplateMenu={() => setIsTemplateMenuOpen(true)}
          onResetFilters={resetAllFilters}
          onClose={() => setContextMenu(null)}
        />
      )}
    </div>
  );
}
