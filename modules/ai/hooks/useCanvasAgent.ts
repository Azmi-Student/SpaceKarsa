"use client";

import { useCallback, useState } from "react";
import { useI18n } from "@/lib/i18n/context";
import type {
  AgentActionStats,
  AgentHistoryEntry,
  RunCanvasAgentResult,
} from "../ai.schema";

export interface AgentChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  stats?: AgentActionStats;
  createdIds?: string[];
  pinnedToCanvas?: boolean;
}

interface AgentApiResponse {
  ok: boolean;
  data?: RunCanvasAgentResult;
  error?: {
    code?: string;
    message?: string;
  };
}

export function useCanvasAgent(workspaceId: string) {
  const { t } = useI18n();
  const [messages, setMessages] = useState<AgentChatMessage[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<{ code?: string; message: string } | null>(
    null,
  );

  const clearError = useCallback(() => setError(null), []);

  const resetConversation = useCallback(() => {
    setMessages([]);
    setError(null);
  }, []);

  const markMessagePinned = useCallback((messageId: string) => {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.id === messageId ? { ...msg, pinnedToCanvas: true } : msg,
      ),
    );
  }, []);

  const runPrompt = useCallback(
    async (input: {
      prompt: string;
      activeView: "canvas" | "board";
      documentId?: string;
      selectedIds?: string[];
      originX: number;
      originY: number;
    }): Promise<RunCanvasAgentResult | null> => {
      const trimmed = input.prompt.trim();
      if (!trimmed || isRunning) return null;

      const userMsgId = crypto.randomUUID();
      const history: AgentHistoryEntry[] = messages.slice(-6).map((m) => ({
        role: m.role,
        text: m.text.slice(0, 1200),
      }));

      setMessages((prev) => [
        ...prev,
        { id: userMsgId, role: "user", text: trimmed },
      ]);
      setIsRunning(true);
      setError(null);

      try {
        const response = await fetch(`/api/workspaces/${workspaceId}/ai/agent`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            prompt: trimmed,
            activeView: input.activeView,
            ...(input.documentId ? { documentId: input.documentId } : {}),
            selectedIds: input.selectedIds ?? [],
            originX: input.originX,
            originY: input.originY,
            history,
          }),
        });

        const body = (await response.json()) as AgentApiResponse;

        if (!response.ok || !body.ok || !body.data) {
          setError({
            code: body.error?.code,
            message:
              body.error?.message ??
              t(
                "Karsa AI Agent failed to process your request.",
                "Karsa AI Agent gagal memproses perintah.",
              ),
          });
          return null;
        }

        const result = body.data;
        const createdIds = [
          ...result.createdElements.map((el) => el.id),
          ...result.createdTaskCards.map((card) => card.id),
        ];

        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            text: result.reply,
            stats: result.stats,
            createdIds,
          },
        ]);

        return result;
      } catch {
        setError({
          message: t(
            "Connection error while reaching Karsa AI Agent.",
            "Koneksi bermasalah saat menghubungi Karsa AI Agent.",
          ),
        });
        return null;
      } finally {
        setIsRunning(false);
      }
    },
    [isRunning, messages, t, workspaceId],
  );

  return {
    messages,
    isRunning,
    error,
    clearError,
    resetConversation,
    markMessagePinned,
    runPrompt,
  };
}
