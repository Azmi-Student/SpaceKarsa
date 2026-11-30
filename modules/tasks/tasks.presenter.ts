import type { TaskStatus } from "@/generated/prisma/client";
import type { TaskSubtask } from "./tasks.schema";

export const MAX_TASK_SUBTASKS = 30;

export const TASK_STATUS_ORDER: readonly TaskStatus[] = [
  "todo",
  "in_progress",
  "done",
];

export const TASK_STATUS_META: Record<
  TaskStatus,
  {
    label: string;
    next: TaskStatus;
    dotClass: string;
    badgeClass: string;
    columnAccent: string;
  }
> = {
  todo: {
    label: "To Do",
    next: "in_progress",
    dotClass: "bg-zinc-400",
    badgeClass: "bg-zinc-100 text-zinc-700 hover:bg-zinc-200",
    columnAccent: "border-zinc-200/90 bg-zinc-50/70",
  },
  in_progress: {
    label: "Proses",
    next: "done",
    dotClass: "bg-amber-500",
    badgeClass: "bg-amber-50 text-amber-700 hover:bg-amber-100",
    columnAccent: "border-amber-200/70 bg-amber-50/30",
  },
  done: {
    label: "Selesai",
    next: "todo",
    dotClass: "bg-emerald-500",
    badgeClass: "bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
    columnAccent: "border-emerald-200/70 bg-emerald-50/30",
  },
};

export function formatTaskDeadline(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function getDeadlineBadgeMeta(
  iso: string,
  isDone: boolean,
): {
  text: string;
  className: string;
  title: string;
} {
  const formatted = formatTaskDeadline(iso);
  if (isDone) {
    return {
      text: formatted,
      className: "bg-emerald-50 text-emerald-700",
      title: "Tugas selesai",
    };
  }

  const diffMs = new Date(iso).getTime() - Date.now();
  if (diffMs < 0) {
    return {
      text: `Terlewat · ${formatted}`,
      className: "bg-red-50 text-red-700 ring-1 ring-red-200/70",
      title: "Tenggat waktu sudah lewat",
    };
  }

  if (diffMs <= 24 * 60 * 60 * 1000) {
    return {
      text: formatted,
      className: "bg-amber-50 text-amber-700 ring-1 ring-amber-200/70",
      title: "Tenggat kurang dari 24 jam",
    };
  }

  return {
    text: formatted,
    className: "bg-zinc-100 text-zinc-600",
    title: "Tenggat waktu tugas",
  };
}

export function deriveStatusFromSubtasks(
  subtasks: TaskSubtask[],
  fallback: TaskStatus,
): TaskStatus {
  if (subtasks.length === 0) return fallback;
  const completedCount = subtasks.filter((item) => item.done).length;
  if (completedCount === 0) return "todo";
  if (completedCount === subtasks.length) return "done";
  return "in_progress";
}

export function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function toggleSubtaskItem(
  subtasks: TaskSubtask[],
  subtaskId: string,
  currentStatus: TaskStatus,
): { subtasks: TaskSubtask[]; status: TaskStatus } {
  const nextSubtasks = subtasks.map((item) =>
    item.id === subtaskId ? { ...item, done: !item.done } : item,
  );
  return {
    subtasks: nextSubtasks,
    status: deriveStatusFromSubtasks(nextSubtasks, currentStatus),
  };
}

export function addSubtaskItem(
  subtasks: TaskSubtask[],
  rawText: string,
  currentStatus: TaskStatus,
): { subtasks: TaskSubtask[]; status: TaskStatus } | null {
  const trimmed = rawText.trim();
  if (!trimmed || subtasks.length >= MAX_TASK_SUBTASKS) return null;
  const nextSubtasks: TaskSubtask[] = [
    ...subtasks,
    { id: crypto.randomUUID(), text: trimmed, done: false },
  ];
  return {
    subtasks: nextSubtasks,
    status: deriveStatusFromSubtasks(nextSubtasks, currentStatus),
  };
}

export function removeSubtaskItem(
  subtasks: TaskSubtask[],
  subtaskId: string,
  currentStatus: TaskStatus,
): { subtasks: TaskSubtask[]; status: TaskStatus } {
  const nextSubtasks = subtasks.filter((item) => item.id !== subtaskId);
  return {
    subtasks: nextSubtasks,
    status: deriveStatusFromSubtasks(nextSubtasks, currentStatus),
  };
}

export function renameSubtaskItem(
  subtasks: TaskSubtask[],
  subtaskId: string,
  rawText: string,
): TaskSubtask[] | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;
  const current = subtasks.find((item) => item.id === subtaskId);
  if (!current || current.text === trimmed) return null;
  return subtasks.map((item) =>
    item.id === subtaskId ? { ...item, text: trimmed } : item,
  );
}

export function assignSubtaskItem(
  subtasks: TaskSubtask[],
  subtaskId: string,
  assigneeName: string | null,
): TaskSubtask[] {
  return subtasks.map((item) =>
    item.id === subtaskId ? { ...item, assigneeName } : item,
  );
}
