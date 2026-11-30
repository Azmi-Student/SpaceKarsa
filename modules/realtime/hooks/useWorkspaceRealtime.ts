"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import type {
  CanvasElementItem,
  CanvasElementPayload,
} from "@/modules/canvas/canvas.schema";
import type { TaskPatchPayload } from "@/modules/tasks/hooks/useTaskCards";
import type { TaskCardItem } from "@/modules/tasks/tasks.schema";
import type {
  ElementUpdateEvent,
  PresenceUser,
  RealtimeBatchPayload,
  RemoteCursor,
  RemoteLiveStroke,
  TaskUpdateEvent,
} from "../realtime.schema";

export type RealtimeConnectionStatus = "connecting" | "connected" | "offline";

interface RealtimeCallbacks {
  onRemoteElementCreate: (element: CanvasElementItem) => void;
  onRemoteElementUpdate: (event: ElementUpdateEvent) => void;
  onRemoteElementDelete: (elementId: string) => void;
  onRemoteTaskCreate: (taskCard: TaskCardItem) => void;
  onRemoteTaskUpdate: (event: TaskUpdateEvent) => void;
  onRemoteTaskDelete: (taskId: string) => void;
  onRemoteWorkspaceTitle: (title: string) => void;
  onRemoteSyncBatch: (batch: RealtimeBatchPayload) => void;
  onRemoteStrokeLive: (stroke: RemoteLiveStroke) => void;
  onRemoteStrokeLiveEnd: (strokeId: string, socketId?: string) => void;
  onRemoteSocketLeave: (socketId: string) => void;
}

interface RealtimeTokenApiResponse {
  ok: boolean;
  data?: {
    token?: string;
  };
}

const CURSOR_THROTTLE_MS = 33;
const STROKE_LIVE_THROTTLE_MS = 33;
const CURSOR_STALE_MS = 7000;

function resolveRealtimeUrl(): string {
  const configured = process.env.NEXT_PUBLIC_REALTIME_URL?.trim();
  if (configured) return configured;
  if (typeof window !== "undefined") {
    return `${window.location.protocol}//${window.location.hostname}:3001`;
  }
  return "http://localhost:3001";
}

export function useWorkspaceRealtime(
  workspaceId: string,
  callbacks: RealtimeCallbacks,
) {
  const [connectionStatus, setConnectionStatus] =
    useState<RealtimeConnectionStatus>("connecting");
  const [onlineUsers, setOnlineUsers] = useState<PresenceUser[]>([]);
  const [remoteCursors, setRemoteCursors] = useState<RemoteCursor[]>([]);

  const socketRef = useRef<Socket | null>(null);
  const callbacksRef = useRef(callbacks);
  const lastCursorSentAtRef = useRef(0);
  const lastStrokeSentAtRef = useRef(0);

  useEffect(() => {
    callbacksRef.current = callbacks;
  }, [callbacks]);

  useEffect(() => {
    let cancelled = false;
    let socket: Socket | null = null;

    async function connect() {
      try {
        const res = await fetch(
          `/api/workspaces/${workspaceId}/realtime-token`,
          { cache: "no-store" },
        );
        const body = (await res.json()) as RealtimeTokenApiResponse;
        if (cancelled || !res.ok || !body.ok || !body.data?.token) {
          if (!cancelled) setConnectionStatus("offline");
          return;
        }

        const url = resolveRealtimeUrl();
        socket = io(url, {
          auth: { token: body.data.token },
          transports: ["websocket", "polling"],
          reconnection: true,
          reconnectionAttempts: 6,
          reconnectionDelay: 1500,
          timeout: 5000,
        });

        socketRef.current = socket;

        socket.on("connect", () => {
          if (!cancelled) setConnectionStatus("connected");
        });

        socket.on("disconnect", () => {
          if (!cancelled) {
            setConnectionStatus("offline");
            setRemoteCursors([]);
          }
        });

        socket.on("connect_error", () => {
          if (!cancelled) {
            setConnectionStatus("offline");
          }
        });

        socket.on("presence:sync", (payload: { users?: PresenceUser[] }) => {
          if (!cancelled && Array.isArray(payload?.users)) {
            setOnlineUsers(payload.users);
          }
        });

        socket.on("cursor:move", (cursor: Omit<RemoteCursor, "updatedAt">) => {
          if (cancelled || !cursor?.socketId) return;
          const now = Date.now();
          setRemoteCursors((prev) => {
            const idx = prev.findIndex((c) => c.socketId === cursor.socketId);
            const nextCursor: RemoteCursor = { ...cursor, updatedAt: now };
            if (idx === -1) return [...prev, nextCursor];
            const copy = [...prev];
            copy[idx] = nextCursor;
            return copy;
          });
        });

        socket.on("cursor:leave", (payload: { socketId?: string }) => {
          if (cancelled || !payload?.socketId) return;
          setRemoteCursors((prev) =>
            prev.filter((c) => c.socketId !== payload.socketId),
          );
          callbacksRef.current.onRemoteSocketLeave(payload.socketId);
        });

        socket.on(
          "element:create",
          (payload: { element?: CanvasElementItem }) => {
            if (!cancelled && payload?.element) {
              callbacksRef.current.onRemoteElementCreate(payload.element);
            }
          },
        );

        socket.on("element:update", (payload: ElementUpdateEvent) => {
          if (!cancelled && payload?.elementId) {
            callbacksRef.current.onRemoteElementUpdate(payload);
          }
        });

        socket.on("element:delete", (payload: { elementId?: string }) => {
          if (!cancelled && payload?.elementId) {
            callbacksRef.current.onRemoteElementDelete(payload.elementId);
          }
        });

        socket.on("task:create", (payload: { taskCard?: TaskCardItem }) => {
          if (!cancelled && payload?.taskCard) {
            callbacksRef.current.onRemoteTaskCreate(payload.taskCard);
          }
        });

        socket.on("task:update", (payload: TaskUpdateEvent) => {
          if (!cancelled && payload?.taskId) {
            callbacksRef.current.onRemoteTaskUpdate(payload);
          }
        });

        socket.on("task:delete", (payload: { taskId?: string }) => {
          if (!cancelled && payload?.taskId) {
            callbacksRef.current.onRemoteTaskDelete(payload.taskId);
          }
        });

        socket.on("workspace:title", (payload: { title?: string }) => {
          if (!cancelled && payload?.title) {
            callbacksRef.current.onRemoteWorkspaceTitle(payload.title);
          }
        });

        socket.on("sync:batch", (payload: RealtimeBatchPayload) => {
          if (!cancelled && payload) {
            callbacksRef.current.onRemoteSyncBatch({
              elements: Array.isArray(payload.elements) ? payload.elements : [],
              taskCards: Array.isArray(payload.taskCards)
                ? payload.taskCards
                : [],
            });
          }
        });

        socket.on("stroke:live", (payload: RemoteLiveStroke) => {
          if (
            !cancelled &&
            payload?.strokeId &&
            Array.isArray(payload.points) &&
            payload.points.length >= 2
          ) {
            callbacksRef.current.onRemoteStrokeLive(payload);
          }
        });

        socket.on(
          "stroke:live:end",
          (payload: { strokeId?: string; socketId?: string }) => {
            if (!cancelled && payload?.strokeId) {
              callbacksRef.current.onRemoteStrokeLiveEnd(
                payload.strokeId,
                payload.socketId,
              );
            }
          },
        );
      } catch {
        if (!cancelled) setConnectionStatus("offline");
      }
    }

    void connect();

    // Prune stale cursors whose owners stopped moving for > 7s
    const pruneTimer = window.setInterval(() => {
      const cutoff = Date.now() - CURSOR_STALE_MS;
      setRemoteCursors((prev) => {
        const filtered = prev.filter((c) => c.updatedAt >= cutoff);
        return filtered.length === prev.length ? prev : filtered;
      });
    }, 3000);

    return () => {
      cancelled = true;
      window.clearInterval(pruneTimer);
      socketRef.current = null;
      if (socket) {
        socket.disconnect();
      }
    };
  }, [workspaceId]);

  const emitCursorMove = useCallback((worldX: number, worldY: number) => {
    const socket = socketRef.current;
    if (!socket?.connected) return;
    const now = performance.now();
    if (now - lastCursorSentAtRef.current < CURSOR_THROTTLE_MS) return;
    lastCursorSentAtRef.current = now;
    socket.emit("cursor:move", { x: worldX, y: worldY });
  }, []);

  const emitCursorLeave = useCallback(() => {
    const socket = socketRef.current;
    if (!socket?.connected) return;
    socket.emit("cursor:leave");
  }, []);

  const emitElementCreate = useCallback((element: CanvasElementItem) => {
    const socket = socketRef.current;
    if (!socket?.connected) return;
    socket.emit("element:create", { element });
  }, []);

  const emitElementUpdate = useCallback(
    (
      elementId: string,
      patch: { posX?: number; posY?: number; payload?: CanvasElementPayload },
    ) => {
      const socket = socketRef.current;
      if (!socket?.connected) return;
      socket.emit("element:update", { elementId, ...patch });
    },
    [],
  );

  const emitElementDelete = useCallback((elementId: string) => {
    const socket = socketRef.current;
    if (!socket?.connected) return;
    socket.emit("element:delete", { elementId });
  }, []);

  const emitTaskCreate = useCallback((taskCard: TaskCardItem) => {
    const socket = socketRef.current;
    if (!socket?.connected) return;
    socket.emit("task:create", { taskCard });
  }, []);

  const emitTaskUpdate = useCallback(
    (taskId: string, patch: TaskPatchPayload) => {
      const socket = socketRef.current;
      if (!socket?.connected) return;
      socket.emit("task:update", { taskId, patch });
    },
    [],
  );

  const emitTaskDelete = useCallback((taskId: string) => {
    const socket = socketRef.current;
    if (!socket?.connected) return;
    socket.emit("task:delete", { taskId });
  }, []);

  const emitWorkspaceTitle = useCallback((title: string) => {
    const socket = socketRef.current;
    if (!socket?.connected) return;
    socket.emit("workspace:title", { title });
  }, []);

  const emitSyncBatch = useCallback((batch: RealtimeBatchPayload) => {
    const socket = socketRef.current;
    if (!socket?.connected) return;
    if (batch.elements.length === 0 && batch.taskCards.length === 0) return;
    socket.emit("sync:batch", batch);
  }, []);

  const emitStrokeLive = useCallback(
    (stroke: Omit<RemoteLiveStroke, "socketId">) => {
      const socket = socketRef.current;
      if (!socket?.connected) return;
      const now = performance.now();
      if (now - lastStrokeSentAtRef.current < STROKE_LIVE_THROTTLE_MS) return;
      lastStrokeSentAtRef.current = now;
      socket.emit("stroke:live", stroke);
    },
    [],
  );

  const emitStrokeLiveEnd = useCallback((strokeId: string) => {
    const socket = socketRef.current;
    if (!socket?.connected) return;
    socket.emit("stroke:live:end", { strokeId });
  }, []);

  return {
    connectionStatus,
    onlineUsers,
    remoteCursors,
    emitCursorMove,
    emitCursorLeave,
    emitElementCreate,
    emitElementUpdate,
    emitElementDelete,
    emitTaskCreate,
    emitTaskUpdate,
    emitTaskDelete,
    emitWorkspaceTitle,
    emitSyncBatch,
    emitStrokeLive,
    emitStrokeLiveEnd,
  };
}
