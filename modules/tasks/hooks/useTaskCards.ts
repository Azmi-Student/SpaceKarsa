"use client";

import { useCallback, useState } from "react";
import type { TaskSourceType, TaskStatus } from "@/generated/prisma/client";
import { useI18n } from "@/lib/i18n/context";
import type { SaveStatus } from "@/modules/canvas/hooks/useCanvasPersistence";
import type { TaskCardItem, TaskSubtask } from "../tasks.schema";

interface TaskCardApiResponse {
  ok: boolean;
  data?: {
    taskCard?: TaskCardItem;
  };
  error?: {
    code?: string;
    message?: string;
  };
}

export interface TaskPatchPayload {
  title?: string;
  courseTag?: string | null;
  subtasks?: TaskSubtask[];
  deadline?: string | null;
  status?: TaskStatus;
  posX?: number;
  posY?: number;
}

export function useTaskCards(
  workspaceId: string,
  initialTaskCards: TaskCardItem[],
) {
  const { t } = useI18n();
  const [taskCards, setTaskCards] = useState<TaskCardItem[]>(initialTaskCards);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatingDocId, setGeneratingDocId] = useState<string | null>(null);
  const [taskSaveStatus, setTaskSaveStatus] = useState<SaveStatus>("saved");
  const [taskError, setTaskError] = useState<{
    code?: string;
    message: string;
  } | null>(null);

  const clearTaskError = useCallback(() => setTaskError(null), []);

  const createManualTask = useCallback(
    async (input: {
      title: string;
      courseTag?: string | null;
      subtasks: TaskSubtask[];
      deadline?: string | null;
      status?: TaskStatus;
      posX: number;
      posY: number;
    }): Promise<TaskCardItem | null> => {
      setIsGenerating(true);
      setTaskError(null);

      try {
        const response = await fetch(`/api/workspaces/${workspaceId}/tasks`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...input,
            status: input.status ?? "todo",
            sourceType: "manual",
          }),
        });
        const body = (await response.json()) as TaskCardApiResponse;

        if (!response.ok || !body.ok || !body.data?.taskCard) {
          setTaskError({
            code: body.error?.code,
            message:
              body.error?.message ??
              t("Failed to create task card.", "Gagal membuat kartu tugas."),
          });
          return null;
        }

        const created = body.data.taskCard;
        setTaskCards((prev) => [...prev, created]);
        return created;
      } catch {
        setTaskError({
          message: t(
            "Connection error while creating task card.",
            "Koneksi bermasalah saat membuat kartu tugas.",
          ),
        });
        return null;
      } finally {
        setIsGenerating(false);
      }
    },
    [t, workspaceId],
  );

  const generateAiTask = useCallback(
    async (input: {
      text?: string;
      documentId?: string;
      sourceType?: TaskSourceType;
      posX: number;
      posY: number;
    }): Promise<TaskCardItem | null> => {
      setIsGenerating(true);
      if (input.documentId) {
        setGeneratingDocId(input.documentId);
      }
      setTaskError(null);

      try {
        const response = await fetch(
          `/api/workspaces/${workspaceId}/tasks/generate`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(input),
          },
        );
        const body = (await response.json()) as TaskCardApiResponse;

        if (!response.ok || !body.ok || !body.data?.taskCard) {
          setTaskError({
            code: body.error?.code,
            message:
              body.error?.message ??
              t(
                "Karsa AI failed to generate a task card.",
                "Karsa AI gagal membuat kartu tugas.",
              ),
          });
          return null;
        }

        const created = body.data.taskCard;
        setTaskCards((prev) => [...prev, created]);
        return created;
      } catch {
        setTaskError({
          message: t(
            "Connection error while reaching Karsa AI.",
            "Koneksi bermasalah saat menghubungi Karsa AI.",
          ),
        });
        return null;
      } finally {
        setIsGenerating(false);
        setGeneratingDocId(null);
      }
    },
    [t, workspaceId],
  );

  const appendTaskCards = useCallback((incoming: TaskCardItem[]) => {
    if (incoming.length === 0) return;
    setTaskCards((prev) => {
      const existingIds = new Set(prev.map((card) => card.id));
      const unique = incoming.filter((card) => !existingIds.has(card.id));
      return unique.length > 0 ? [...prev, ...unique] : prev;
    });
  }, []);

  const replaceTaskCards = useCallback((nextCards: TaskCardItem[]) => {
    setTaskCards(nextCards);
  }, []);

  const applyRemoteTaskUpdate = useCallback(
    (taskId: string, patch: TaskPatchPayload) => {
      setTaskCards((prev) =>
        prev.map((card) =>
          card.id === taskId
            ? {
                ...card,
                ...(patch.title !== undefined ? { title: patch.title } : {}),
                ...(patch.courseTag !== undefined
                  ? { courseTag: patch.courseTag }
                  : {}),
                ...(patch.subtasks !== undefined
                  ? { subtasks: patch.subtasks }
                  : {}),
                ...(patch.deadline !== undefined
                  ? { deadline: patch.deadline }
                  : {}),
                ...(patch.status !== undefined ? { status: patch.status } : {}),
                ...(patch.posX !== undefined ? { posX: patch.posX } : {}),
                ...(patch.posY !== undefined ? { posY: patch.posY } : {}),
                updatedAt: new Date().toISOString(),
              }
            : card,
        ),
      );
    },
    [],
  );

  const applyRemoteTaskDelete = useCallback((taskId: string) => {
    setTaskCards((prev) => prev.filter((card) => card.id !== taskId));
  }, []);

  const updateTaskLocalPosition = useCallback(
    (taskId: string, posX: number, posY: number) => {
      setTaskCards((prev) =>
        prev.map((card) =>
          card.id === taskId ? { ...card, posX, posY } : card,
        ),
      );
    },
    [],
  );

  const updateTask = useCallback(
    async (taskId: string, patch: TaskPatchPayload) => {
      setTaskCards((prev) =>
        prev.map((card) =>
          card.id === taskId
            ? {
                ...card,
                ...(patch.title !== undefined ? { title: patch.title } : {}),
                ...(patch.courseTag !== undefined
                  ? { courseTag: patch.courseTag }
                  : {}),
                ...(patch.subtasks !== undefined
                  ? { subtasks: patch.subtasks }
                  : {}),
                ...(patch.deadline !== undefined
                  ? { deadline: patch.deadline }
                  : {}),
                ...(patch.status !== undefined ? { status: patch.status } : {}),
                ...(patch.posX !== undefined ? { posX: patch.posX } : {}),
                ...(patch.posY !== undefined ? { posY: patch.posY } : {}),
                updatedAt: new Date().toISOString(),
              }
            : card,
        ),
      );

      setTaskSaveStatus("saving");
      try {
        const res = await fetch(`/api/workspaces/${workspaceId}/tasks/${taskId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(patch),
        });
        setTaskSaveStatus(res.ok ? "saved" : "error");
      } catch {
        setTaskSaveStatus("error");
      }
    },
    [workspaceId],
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      setTaskCards((prev) => prev.filter((card) => card.id !== taskId));
      setTaskSaveStatus("saving");
      try {
        const res = await fetch(`/api/workspaces/${workspaceId}/tasks/${taskId}`, {
          method: "DELETE",
        });
        setTaskSaveStatus(res.ok || res.status === 404 ? "saved" : "error");
      } catch {
        setTaskSaveStatus("error");
      }
    },
    [workspaceId],
  );

  return {
    taskCards,
    isGenerating,
    generatingDocId,
    taskSaveStatus,
    taskError,
    clearTaskError,
    createManualTask,
    generateAiTask,
    appendTaskCards,
    replaceTaskCards,
    applyRemoteTaskUpdate,
    applyRemoteTaskDelete,
    updateTaskLocalPosition,
    updateTask,
    deleteTask,
  };
}
