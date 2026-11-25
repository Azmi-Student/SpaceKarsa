"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  CanvasElementItem,
  UpdateCanvasElementInput,
} from "../canvas.schema";

export type SaveStatus = "saved" | "saving" | "error";

export function useCanvasPersistence(workspaceId: string) {
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const pendingCountRef = useRef(0);
  const inFlightCreatesRef = useRef(new Map<string, Promise<void>>());
  const updateTimersRef = useRef(
    new Map<string, ReturnType<typeof setTimeout>>(),
  );

  const beginRequest = useCallback(() => {
    pendingCountRef.current += 1;
    setSaveStatus("saving");
  }, []);

  const endRequest = useCallback((failed: boolean) => {
    pendingCountRef.current = Math.max(0, pendingCountRef.current - 1);
    if (failed) {
      setSaveStatus("error");
      return;
    }
    if (pendingCountRef.current === 0) {
      setSaveStatus("saved");
    }
  }, []);

  const persistCreate = useCallback(
    (element: CanvasElementItem) => {
      beginRequest();
      const promise = (async () => {
        try {
          const response = await fetch(
            `/api/workspaces/${workspaceId}/elements`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                id: element.id,
                type: element.type,
                posX: element.posX,
                posY: element.posY,
                payload: element.payload,
              }),
            },
          );
          endRequest(!response.ok);
        } catch {
          endRequest(true);
        } finally {
          inFlightCreatesRef.current.delete(element.id);
        }
      })();

      inFlightCreatesRef.current.set(element.id, promise);
      return promise;
    },
    [workspaceId, beginRequest, endRequest],
  );

  const persistUpdate = useCallback(
    (
      elementId: string,
      patch: UpdateCanvasElementInput,
      debounceMs = 350,
    ) => {
      const existingTimer = updateTimersRef.current.get(elementId);
      if (existingTimer) {
        clearTimeout(existingTimer);
      }

      setSaveStatus("saving");

      const runPatch = async () => {
        updateTimersRef.current.delete(elementId);
        const pendingCreate = inFlightCreatesRef.current.get(elementId);
        if (pendingCreate) {
          await pendingCreate;
        }

        beginRequest();
        try {
          const response = await fetch(
            `/api/workspaces/${workspaceId}/elements/${elementId}`,
            {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(patch),
            },
          );
          endRequest(!response.ok);
        } catch {
          endRequest(true);
        }
      };

      if (debounceMs <= 0) {
        void runPatch();
        return;
      }

      const timer = setTimeout(() => {
        void runPatch();
      }, debounceMs);
      updateTimersRef.current.set(elementId, timer);
    },
    [workspaceId, beginRequest, endRequest],
  );

  const persistDelete = useCallback(
    async (elementId: string) => {
      const existingTimer = updateTimersRef.current.get(elementId);
      if (existingTimer) {
        clearTimeout(existingTimer);
        updateTimersRef.current.delete(elementId);
      }

      const pendingCreate = inFlightCreatesRef.current.get(elementId);
      if (pendingCreate) {
        await pendingCreate;
      }

      beginRequest();
      try {
        const response = await fetch(
          `/api/workspaces/${workspaceId}/elements/${elementId}`,
          { method: "DELETE" },
        );
        endRequest(!response.ok && response.status !== 404);
      } catch {
        endRequest(true);
      }
    },
    [workspaceId, beginRequest, endRequest],
  );

  useEffect(() => {
    const timers = updateTimersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  return {
    saveStatus,
    persistCreate,
    persistUpdate,
    persistDelete,
  };
}
