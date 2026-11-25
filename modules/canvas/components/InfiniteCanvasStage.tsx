"use client";

import {
  AlertCircle,
  ArrowLeft,
  Check,
  Loader2,
  Maximize2,
  Minus,
  Pencil,
  Plus,
  Users,
} from "lucide-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent as ReactDragEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { SessionUser } from "@/modules/auth/auth.schema";
import { ShareLinkButton } from "@/modules/workspaces/components/ShareLinkButton";
import type { WorkspaceSummary } from "@/modules/workspaces/workspaces.schema";
import {
  DEFAULT_STICKY_HEIGHT,
  DEFAULT_STICKY_WIDTH,
  INK_COLORS,
  ZOOM_STEP,
  type CanvasTool,
} from "../canvas.constants";
import {
  clampZoom,
  computeContentBounds,
  drawStrokePath,
  hitTestStroke,
  screenToWorld,
  type ViewportState,
} from "../canvas.geometry";
import type {
  CanvasElementItem,
  StickyColor,
  StickyPayload,
  StrokePayload,
  TextPayload,
} from "../canvas.schema";
import {
  useCanvasPersistence,
  type SaveStatus,
} from "../hooks/useCanvasPersistence";
import { DocumentUploadDialog } from "@/modules/documents/components/DocumentUploadDialog";
import type { DocumentTypeValue } from "@/modules/documents/documents.constants";
import { ACCEPTED_FILE_INPUT } from "@/modules/documents/documents.constants";
import { useDocumentUpload } from "@/modules/documents/hooks/useDocumentUpload";
import {
  KarsaAiDialog,
  type SelectableWorkspaceDoc,
} from "@/modules/tasks/components/KarsaAiDialog";
import { TaskCardNode } from "@/modules/tasks/components/TaskCardNode";
import { useTaskCards } from "@/modules/tasks/hooks/useTaskCards";
import type { TaskCardItem } from "@/modules/tasks/tasks.schema";
import { CanvasToolbar } from "./CanvasToolbar";
import { DocumentNode } from "./DocumentNode";
import { StickyNoteNode } from "./StickyNoteNode";
import { TextElementNode } from "./TextElementNode";

interface InfiniteCanvasStageProps {
  workspace: WorkspaceSummary;
  user: SessionUser;
  initialElements: CanvasElementItem[];
  initialTaskCards: TaskCardItem[];
}

type HistoryAction =
  | { type: "create"; element: CanvasElementItem }
  | { type: "delete"; element: CanvasElementItem }
  | {
      type: "move";
      elementId: string;
      from: { posX: number; posY: number };
      to: { posX: number; posY: number };
    };

interface ActiveStroke {
  points: number[];
  color: string;
  strokeWidth: number;
}

interface DragNodeState {
  kind: "element" | "task";
  id: string;
  startClientX: number;
  startClientY: number;
  originPosX: number;
  originPosY: number;
  latestPosX: number;
  latestPosY: number;
}

interface PanState {
  startClientX: number;
  startClientY: number;
  originX: number;
  originY: number;
}

interface PinchState {
  initialDistance: number;
  initialZoom: number;
  worldCenterX: number;
  worldCenterY: number;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable;
}

function createElementId(): string {
  return crypto.randomUUID();
}

export function InfiniteCanvasStage({
  workspace,
  user,
  initialElements,
  initialTaskCards,
}: InfiniteCanvasStageProps) {
  const [elements, setElements] =
    useState<CanvasElementItem[]>(initialElements);
  const [workspaceTitle, setWorkspaceTitle] = useState(workspace.title);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [draftWorkspaceTitle, setDraftWorkspaceTitle] = useState(
    workspace.title,
  );
  const [titleSaveStatus, setTitleSaveStatus] = useState<SaveStatus>("saved");
  const [activeTool, setActiveTool] = useState<CanvasTool>("select");
  const [isSpaceHeld, setIsSpaceHeld] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newlyCreatedId, setNewlyCreatedId] = useState<string | null>(null);
  const [isKarsaAiOpen, setIsKarsaAiOpen] = useState(false);
  const [pendingUpload, setPendingUpload] = useState<{
    file: File;
    worldX: number;
    worldY: number;
  } | null>(null);
  const [isFileDragOver, setIsFileDragOver] = useState(false);

  const [inkColor, setInkColor] = useState<string>(INK_COLORS[0].hex);
  const [strokeWidth, setStrokeWidth] = useState<number>(4);
  const [stickyColor, setStickyColor] = useState<StickyColor>("amber");
  const [textSize, setTextSize] = useState<number>(20);

  const [viewport, setViewport] = useState<ViewportState>({
    x: 0,
    y: 0,
    zoom: 1,
  });

  const [undoStack, setUndoStack] = useState<HistoryAction[]>([]);
  const [redoStack, setRedoStack] = useState<HistoryAction[]>([]);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const [isPanningVisual, setIsPanningVisual] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStrokeRef = useRef<ActiveStroke | null>(null);
  const panStateRef = useRef<PanState | null>(null);
  const dragNodeRef = useRef<DragNodeState | null>(null);
  const isErasingRef = useRef(false);
  const activePointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchStateRef = useRef<PinchState | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const elementsRef = useRef(elements);
  const viewportRef = useRef(viewport);
  const stageSizeRef = useRef(stageSize);

  useEffect(() => {
    elementsRef.current = elements;
  }, [elements]);

  useEffect(() => {
    viewportRef.current = viewport;
  }, [viewport]);

  useEffect(() => {
    stageSizeRef.current = stageSize;
  }, [stageSize]);

  const { saveStatus, persistCreate, persistUpdate, persistDelete } =
    useCanvasPersistence(workspace.id);
  const {
    upload: uploadDocument,
    isUploading,
    error: uploadError,
    clearError: clearUploadError,
  } = useDocumentUpload(workspace.id);
  const {
    taskCards,
    isGenerating: isTaskGenerating,
    generatingDocId,
    taskSaveStatus,
    taskError,
    clearTaskError,
    createManualTask,
    generateAiTask,
    updateTaskLocalPosition,
    updateTask,
    deleteTask,
  } = useTaskCards(workspace.id, initialTaskCards);

  const taskCardsRef = useRef(taskCards);
  useEffect(() => {
    taskCardsRef.current = taskCards;
  }, [taskCards]);

  const combinedSaveStatus: SaveStatus =
    saveStatus === "error" ||
    taskSaveStatus === "error" ||
    titleSaveStatus === "error"
      ? "error"
      : saveStatus === "saving" ||
          taskSaveStatus === "saving" ||
          titleSaveStatus === "saving"
        ? "saving"
        : "saved";

  const isCreator = workspace.accessRole === "creator";

  const commitWorkspaceTitle = useCallback(async () => {
    const trimmed = draftWorkspaceTitle.trim();
    setIsEditingTitle(false);

    if (!trimmed || trimmed === workspaceTitle) {
      setDraftWorkspaceTitle(workspaceTitle);
      return;
    }

    const previousTitle = workspaceTitle;
    setWorkspaceTitle(trimmed);
    setTitleSaveStatus("saving");

    try {
      const response = await fetch(`/api/workspaces/${workspace.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed }),
      });

      if (!response.ok) {
        setWorkspaceTitle(previousTitle);
        setDraftWorkspaceTitle(previousTitle);
        setTitleSaveStatus("error");
        return;
      }

      setTitleSaveStatus("saved");
    } catch {
      setWorkspaceTitle(previousTitle);
      setDraftWorkspaceTitle(previousTitle);
      setTitleSaveStatus("error");
    }
  }, [draftWorkspaceTitle, workspace.id, workspaceTitle]);

  const selectableDocs = useMemo<SelectableWorkspaceDoc[]>(
    () =>
      elements
        .filter((el) => el.payload.kind === "document" && el.payload.chunkCount > 0)
        .map((el) => {
          const docPayload = el.payload as Extract<
            CanvasElementItem["payload"],
            { kind: "document" }
          >;
          return {
            documentId: docPayload.documentId,
            fileName: docPayload.fileName,
            docType: docPayload.docType,
          };
        }),
    [elements],
  );

  const effectiveTool: CanvasTool = isSpaceHeld ? "pan" : activeTool;

  const strokes = useMemo(
    () =>
      elements.filter(
        (el): el is CanvasElementItem & { payload: StrokePayload } =>
          el.payload.kind === "stroke",
      ),
    [elements],
  );

  const pushHistory = useCallback((action: HistoryAction) => {
    setUndoStack((prev) => [...prev.slice(-49), action]);
    setRedoStack([]);
  }, []);

  const addElement = useCallback(
    (
      element: CanvasElementItem,
      recordHistory = element.payload.kind !== "document",
    ) => {
      setElements((prev) => [...prev, element]);
      if (recordHistory) {
        pushHistory({ type: "create", element });
      }
      void persistCreate(element);
    },
    [persistCreate, pushHistory],
  );

  const removeElementById = useCallback(
    (elementId: string, recordHistory = true) => {
      const removed = elementsRef.current.find((item) => item.id === elementId);
      setElements((prev) => prev.filter((item) => item.id !== elementId));

      setSelectedId((prev) => (prev === elementId ? null : prev));

      if (removed && recordHistory && removed.payload.kind !== "document") {
        pushHistory({ type: "delete", element: removed });
      }
      void persistDelete(elementId);
    },
    [persistDelete, pushHistory],
  );

  const updateElementPayload = useCallback(
    (elementId: string, nextPayload: StickyPayload | TextPayload) => {
      setElements((prev) =>
        prev.map((item) =>
          item.id === elementId
            ? {
                ...item,
                payload: nextPayload,
                updatedAt: new Date().toISOString(),
              }
            : item,
        ),
      );
      persistUpdate(elementId, { payload: nextPayload }, 350);
    },
    [persistUpdate],
  );

  const handleUndo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setRedoStack((r) => [...r, last]);

      if (last.type === "create") {
        setElements((els) => els.filter((el) => el.id !== last.element.id));
        setSelectedId((sel) => (sel === last.element.id ? null : sel));
        void persistDelete(last.element.id);
      } else if (last.type === "delete") {
        setElements((els) => [...els, last.element]);
        void persistCreate(last.element);
      } else if (last.type === "move") {
        setElements((els) =>
          els.map((el) =>
            el.id === last.elementId
              ? { ...el, posX: last.from.posX, posY: last.from.posY }
              : el,
          ),
        );
        persistUpdate(last.elementId, last.from, 0);
      }

      return prev.slice(0, -1);
    });
  }, [persistCreate, persistDelete, persistUpdate]);

  const handleRedo = useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[prev.length - 1];
      setUndoStack((u) => [...u, next]);

      if (next.type === "create") {
        setElements((els) => [...els, next.element]);
        void persistCreate(next.element);
      } else if (next.type === "delete") {
        setElements((els) => els.filter((el) => el.id !== next.element.id));
        setSelectedId((sel) => (sel === next.element.id ? null : sel));
        void persistDelete(next.element.id);
      } else if (next.type === "move") {
        setElements((els) =>
          els.map((el) =>
            el.id === next.elementId
              ? { ...el, posX: next.to.posX, posY: next.to.posY }
              : el,
          ),
        );
        persistUpdate(next.elementId, next.to, 0);
      }

      return prev.slice(0, -1);
    });
  }, [persistCreate, persistDelete, persistUpdate]);

  // Render all persisted strokes + live stroke onto HiDPI HTML5 Canvas
  const renderStrokesCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    const targetWidth = Math.floor(stageSize.width * dpr);
    const targetHeight = Math.floor(stageSize.height * dpr);

    if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.setTransform(
      dpr * viewport.zoom,
      0,
      0,
      dpr * viewport.zoom,
      dpr * viewport.x,
      dpr * viewport.y,
    );

    for (const stroke of strokes) {
      drawStrokePath(
        ctx,
        stroke.payload.points,
        stroke.payload.color,
        stroke.payload.strokeWidth,
      );
    }

    const live = activeStrokeRef.current;
    if (live) {
      drawStrokePath(ctx, live.points, live.color, live.strokeWidth);
    }
  }, [stageSize.height, stageSize.width, strokes, viewport]);

  useEffect(() => {
    renderStrokesCanvas();
  }, [renderStrokesCanvas]);

  // Keep canvas size in sync with stage dimensions
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const updateSize = () => {
      const rect = stage.getBoundingClientRect();
      setStageSize({ width: rect.width, height: rect.height });
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const zoomAtPoint = useCallback(
    (nextZoomRaw: number, screenX: number, screenY: number) => {
      setViewport((prev) => {
        const nextZoom = clampZoom(nextZoomRaw);
        if (nextZoom === prev.zoom) return prev;
        const worldX = (screenX - prev.x) / prev.zoom;
        const worldY = (screenY - prev.y) / prev.zoom;
        return {
          zoom: nextZoom,
          x: screenX - worldX * nextZoom,
          y: screenY - worldY * nextZoom,
        };
      });
    },
    [],
  );

  const handleZoomStep = useCallback(
    (direction: 1 | -1) => {
      const { width, height } = stageSizeRef.current;
      zoomAtPoint(
        viewportRef.current.zoom + direction * ZOOM_STEP,
        width / 2,
        height / 2,
      );
    },
    [zoomAtPoint],
  );

  const handleResetZoom100 = useCallback(() => {
    const { width, height } = stageSizeRef.current;
    zoomAtPoint(1, width / 2, height / 2);
  }, [zoomAtPoint]);

  const handleFitToContent = useCallback(() => {
    const bounds = computeContentBounds(
      elementsRef.current,
      taskCardsRef.current.map((card) => ({
        posX: card.posX,
        posY: card.posY,
        subtasksCount: card.subtasks.length,
      })),
    );

    if (!bounds) {
      setViewport({ x: 0, y: 0, zoom: 1 });
      return;
    }

    const { width, height } = stageSizeRef.current;
    if (width <= 0 || height <= 0) return;

    const padX = width >= 640 ? 96 : 36;
    const padY = width >= 640 ? 64 : 84;
    const availW = Math.max(120, width - padX * 2);
    const availH = Math.max(120, height - padY * 2);

    const contentW = Math.max(1, bounds.maxX - bounds.minX);
    const contentH = Math.max(1, bounds.maxY - bounds.minY);
    const targetZoom = clampZoom(
      Math.min(1.2, availW / contentW, availH / contentH),
    );

    const centerX = (bounds.minX + bounds.maxX) / 2;
    const centerY = (bounds.minY + bounds.maxY) / 2;

    setViewport({
      zoom: targetZoom,
      x: width / 2 - centerX * targetZoom,
      y: height / 2 - centerY * targetZoom,
    });
  }, []);

  // Native non-passive wheel listener: stops browser pinch-zoom on Ctrl+wheel
  // and delivers smooth exponential zoom + Shift/trackpad horizontal pan.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();

      const rect = stage.getBoundingClientRect();
      const pointerX = event.clientX - rect.left;
      const pointerY = event.clientY - rect.top;

      // Normalize deltaMode (0: pixel, 1: line, 2: page)
      const scale =
        event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rect.height : 1;
      const dx = event.deltaX * scale;
      const dy = event.deltaY * scale;

      if (event.ctrlKey || event.metaKey) {
        const nextZoom = viewportRef.current.zoom * Math.exp(-dy * 0.008);
        zoomAtPoint(nextZoom, pointerX, pointerY);
        return;
      }

      if (event.shiftKey || (Math.abs(dx) > 0 && Math.abs(dx) >= Math.abs(dy))) {
        const panDx = event.shiftKey && dx === 0 ? dy : dx;
        const panDy = event.shiftKey && dx === 0 ? 0 : dy;
        setViewport((prev) => ({
          ...prev,
          x: prev.x - panDx,
          y: prev.y - panDy,
        }));
        return;
      }

      const nextZoom = viewportRef.current.zoom * Math.exp(-dy * 0.0018);
      zoomAtPoint(nextZoom, pointerX, pointerY);
    };

    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, [zoomAtPoint]);

  // Keyboard shortcuts (V, H, P, E, T, S, F, Space pan, Delete, Undo/Redo, Ctrl+/- /0)
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (isEditableTarget(event.target)) {
        if (event.key === "Escape") {
          (event.target as HTMLElement).blur();
        }
        return;
      }

      if (event.ctrlKey || event.metaKey) {
        const lower = event.key.toLowerCase();
        if (lower === "z") {
          event.preventDefault();
          if (event.shiftKey) {
            handleRedo();
          } else {
            handleUndo();
          }
          return;
        }
        if (event.key === "=" || event.key === "+") {
          event.preventDefault();
          handleZoomStep(1);
          return;
        }
        if (event.key === "-") {
          event.preventDefault();
          handleZoomStep(-1);
          return;
        }
        if (event.key === "0") {
          event.preventDefault();
          handleResetZoom100();
          return;
        }
      }

      if (
        (event.key === "Delete" || event.key === "Backspace") &&
        selectedId
      ) {
        event.preventDefault();
        const targetElement = elementsRef.current.find(
          (item) => item.id === selectedId,
        );
        if (targetElement) {
          if (targetElement.payload.kind !== "document") {
            removeElementById(selectedId);
          }
          return;
        }

        const targetTask = taskCardsRef.current.find(
          (item) => item.id === selectedId,
        );
        if (targetTask) {
          setSelectedId(null);
          void deleteTask(targetTask.id);
        }
        return;
      }

      if (event.code === "Space" && !event.repeat) {
        event.preventDefault();
        setIsSpaceHeld(true);
        return;
      }

      const key = event.key.toLowerCase();
      if (key === "v") setActiveTool("select");
      else if (key === "h") setActiveTool("pan");
      else if (key === "p") setActiveTool("draw");
      else if (key === "e") setActiveTool("eraser");
      else if (key === "t") setActiveTool("text");
      else if (key === "s") setActiveTool("sticky");
      else if (key === "f") handleFitToContent();
      else if (key === "escape") setSelectedId(null);
    }

    function handleKeyUp(event: KeyboardEvent) {
      if (event.code === "Space") {
        setIsSpaceHeld(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [
    deleteTask,
    handleFitToContent,
    handleRedo,
    handleResetZoom100,
    handleUndo,
    handleZoomStep,
    removeElementById,
    selectedId,
  ]);

  const eraseStrokeAtWorld = useCallback(
    (worldX: number, worldY: number) => {
      const tolerance = 12 / viewport.zoom;
      const hit = strokes.find((stroke) =>
        hitTestStroke(worldX, worldY, stroke.payload, tolerance),
      );
      if (hit) {
        removeElementById(hit.id);
      }
    },
    [removeElementById, strokes, viewport.zoom],
  );

  const handleStagePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const stage = stageRef.current;
      if (!stage) return;

      const rect = stage.getBoundingClientRect();
      const localX = event.clientX - rect.left;
      const localY = event.clientY - rect.top;

      activePointersRef.current.set(event.pointerId, { x: localX, y: localY });

      // 2-finger pinch zoom & pan on touch devices
      if (activePointersRef.current.size === 2) {
        activeStrokeRef.current = null;
        panStateRef.current = null;
        isErasingRef.current = false;

        const pts = Array.from(activePointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        const worldMid = screenToWorld(midX, midY, viewport);

        pinchStateRef.current = {
          initialDistance: Math.max(dist, 1),
          initialZoom: viewport.zoom,
          worldCenterX: worldMid.x,
          worldCenterY: worldMid.y,
        };
        return;
      }

      const world = screenToWorld(localX, localY, viewport);

      // Middle mouse button or Pan tool -> Pan viewport
      if (event.button === 1 || effectiveTool === "pan") {
        event.preventDefault();
        stage.setPointerCapture(event.pointerId);
        panStateRef.current = {
          startClientX: event.clientX,
          startClientY: event.clientY,
          originX: viewport.x,
          originY: viewport.y,
        };
        setIsPanningVisual(true);
        return;
      }

      if (event.button !== 0) return;

      if (effectiveTool === "draw") {
        setSelectedId(null);
        stage.setPointerCapture(event.pointerId);
        activeStrokeRef.current = {
          points: [world.x, world.y],
          color: inkColor,
          strokeWidth,
        };
        renderStrokesCanvas();
        return;
      }

      if (effectiveTool === "eraser") {
        stage.setPointerCapture(event.pointerId);
        isErasingRef.current = true;
        eraseStrokeAtWorld(world.x, world.y);
        return;
      }

      if (effectiveTool === "sticky") {
        const now = new Date().toISOString();
        const id = createElementId();
        const element: CanvasElementItem = {
          id,
          workspaceId: workspace.id,
          type: "sticky",
          posX: world.x - DEFAULT_STICKY_WIDTH / 2,
          posY: world.y - DEFAULT_STICKY_HEIGHT / 2,
          payload: {
            kind: "sticky",
            content: "",
            color: stickyColor,
            width: DEFAULT_STICKY_WIDTH,
            height: DEFAULT_STICKY_HEIGHT,
          },
          createdAt: now,
          updatedAt: now,
        };
        addElement(element);
        setSelectedId(id);
        setNewlyCreatedId(id);
        setActiveTool("select");
        return;
      }

      if (effectiveTool === "text") {
        const now = new Date().toISOString();
        const id = createElementId();
        const element: CanvasElementItem = {
          id,
          workspaceId: workspace.id,
          type: "text",
          posX: world.x - 16,
          posY: world.y - textSize,
          payload: {
            kind: "text",
            content: "",
            fontSize: textSize,
            color: inkColor,
          },
          createdAt: now,
          updatedAt: now,
        };
        addElement(element);
        setSelectedId(id);
        setNewlyCreatedId(id);
        setActiveTool("select");
        return;
      }

      // Select tool on empty canvas -> clear selection & pan smoothly
      setSelectedId(null);
      stage.setPointerCapture(event.pointerId);
      panStateRef.current = {
        startClientX: event.clientX,
        startClientY: event.clientY,
        originX: viewport.x,
        originY: viewport.y,
      };
      setIsPanningVisual(true);
    },
    [
      addElement,
      effectiveTool,
      eraseStrokeAtWorld,
      inkColor,
      renderStrokesCanvas,
      stickyColor,
      strokeWidth,
      textSize,
      viewport,
      workspace.id,
    ],
  );

  const handleStagePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const stage = stageRef.current;
      if (!stage) return;

      const rect = stage.getBoundingClientRect();
      const localX = event.clientX - rect.left;
      const localY = event.clientY - rect.top;

      if (activePointersRef.current.has(event.pointerId)) {
        activePointersRef.current.set(event.pointerId, {
          x: localX,
          y: localY,
        });
      }

      // 2-finger pinch zoom & pan
      if (pinchStateRef.current && activePointersRef.current.size === 2) {
        const pts = Array.from(activePointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        const pinch = pinchStateRef.current;

        const nextZoom = clampZoom(
          pinch.initialZoom * (dist / pinch.initialDistance),
        );
        setViewport({
          zoom: nextZoom,
          x: midX - pinch.worldCenterX * nextZoom,
          y: midY - pinch.worldCenterY * nextZoom,
        });
        return;
      }

      // Dragging an existing sticky note, text, document, or task card node
      if (dragNodeRef.current) {
        const drag = dragNodeRef.current;
        const dx = (event.clientX - drag.startClientX) / viewport.zoom;
        const dy = (event.clientY - drag.startClientY) / viewport.zoom;
        const nextPosX = drag.originPosX + dx;
        const nextPosY = drag.originPosY + dy;

        drag.latestPosX = nextPosX;
        drag.latestPosY = nextPosY;

        if (drag.kind === "task") {
          updateTaskLocalPosition(drag.id, nextPosX, nextPosY);
        } else {
          setElements((prev) =>
            prev.map((item) =>
              item.id === drag.id
                ? { ...item, posX: nextPosX, posY: nextPosY }
                : item,
            ),
          );
        }
        return;
      }

      // Panning viewport
      if (panStateRef.current) {
        const pan = panStateRef.current;
        setViewport((prev) => ({
          ...prev,
          x: pan.originX + (event.clientX - pan.startClientX),
          y: pan.originY + (event.clientY - pan.startClientY),
        }));
        return;
      }

      // Freehand drawing
      if (activeStrokeRef.current) {
        const world = screenToWorld(localX, localY, viewport);
        const pts = activeStrokeRef.current.points;
        const prevX = pts[pts.length - 2];
        const prevY = pts[pts.length - 1];

        if (Math.hypot(world.x - prevX, world.y - prevY) >= 2 / viewport.zoom) {
          pts.push(world.x, world.y);
          renderStrokesCanvas();
        }
        return;
      }

      // Erasing strokes while dragging
      if (isErasingRef.current) {
        const world = screenToWorld(localX, localY, viewport);
        eraseStrokeAtWorld(world.x, world.y);
      }
    },
    [eraseStrokeAtWorld, renderStrokesCanvas, updateTaskLocalPosition, viewport],
  );

  const handleStagePointerUp = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      activePointersRef.current.delete(event.pointerId);
      if (activePointersRef.current.size < 2) {
        pinchStateRef.current = null;
      }

      if (dragNodeRef.current) {
        const drag = dragNodeRef.current;
        dragNodeRef.current = null;

        const moved =
          Math.abs(drag.latestPosX - drag.originPosX) > 0.5 ||
          Math.abs(drag.latestPosY - drag.originPosY) > 0.5;

        if (moved) {
          if (drag.kind === "task") {
            void updateTask(drag.id, {
              posX: drag.latestPosX,
              posY: drag.latestPosY,
            });
          } else {
            pushHistory({
              type: "move",
              elementId: drag.id,
              from: { posX: drag.originPosX, posY: drag.originPosY },
              to: { posX: drag.latestPosX, posY: drag.latestPosY },
            });
            persistUpdate(
              drag.id,
              { posX: drag.latestPosX, posY: drag.latestPosY },
              0,
            );
          }
        }
      }

      if (panStateRef.current) {
        panStateRef.current = null;
        setIsPanningVisual(false);
      }

      if (activeStrokeRef.current) {
        const finished = activeStrokeRef.current;
        activeStrokeRef.current = null;

        if (finished.points.length >= 2) {
          const now = new Date().toISOString();
          const strokeElement: CanvasElementItem = {
            id: createElementId(),
            workspaceId: workspace.id,
            type: "stroke",
            posX: finished.points[0],
            posY: finished.points[1],
            payload: {
              kind: "stroke",
              points: finished.points,
              color: finished.color,
              strokeWidth: finished.strokeWidth,
            },
            createdAt: now,
            updatedAt: now,
          };
          addElement(strokeElement);
        }
      }

      isErasingRef.current = false;
    },
    [addElement, persistUpdate, pushHistory, updateTask, workspace.id],
  );

  const startNodeDrag = useCallback(
    (
      kind: "element" | "task",
      node: { id: string; posX: number; posY: number },
      event: ReactPointerEvent<HTMLElement>,
    ) => {
      const stage = stageRef.current;
      if (stage) {
        stage.setPointerCapture(event.pointerId);
      }
      dragNodeRef.current = {
        kind,
        id: node.id,
        startClientX: event.clientX,
        startClientY: event.clientY,
        originPosX: node.posX,
        originPosY: node.posY,
        latestPosX: node.posX,
        latestPosY: node.posY,
      };
    },
    [],
  );

  const stageCursorClass = useMemo(() => {
    if (isPanningVisual) return "cursor-grabbing";
    if (effectiveTool === "pan") return "cursor-grab";
    if (effectiveTool === "draw" || effectiveTool === "eraser") {
      return "cursor-crosshair";
    }
    if (effectiveTool === "text") return "cursor-text";
    if (effectiveTool === "sticky") return "cursor-copy";
    return "cursor-default";
  }, [effectiveTool, isPanningVisual]);

  const gridSpacing = Math.max(10, 22 * viewport.zoom);

  const openUploadDialog = useCallback(
    (file: File, screenX: number, screenY: number) => {
      clearUploadError();
      const world = screenToWorld(screenX, screenY, viewport);
      const existingDocuments = elementsRef.current.filter(
        (item) => item.payload.kind === "document",
      ).length;
      const stagger = (existingDocuments % 6) * 28;

      setPendingUpload({
        file,
        worldX: world.x - 136 + stagger,
        worldY: world.y - 56 + stagger,
      });
    },
    [clearUploadError, viewport],
  );

  const handleFileInputChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (file) {
        openUploadDialog(file, stageSize.width / 2, stageSize.height / 2);
      }
    },
    [openUploadDialog, stageSize.height, stageSize.width],
  );

  const handleFileDragOver = useCallback(
    (event: ReactDragEvent<HTMLDivElement>) => {
      if (!Array.from(event.dataTransfer.types).includes("Files")) return;
      event.preventDefault();
      setIsFileDragOver(true);
    },
    [],
  );

  const handleFileDragLeave = useCallback(
    (event: ReactDragEvent<HTMLDivElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
        setIsFileDragOver(false);
      }
    },
    [],
  );

  const handleFileDrop = useCallback(
    (event: ReactDragEvent<HTMLDivElement>) => {
      event.preventDefault();
      setIsFileDragOver(false);

      const file = event.dataTransfer.files[0];
      const stage = stageRef.current;
      if (!file || !stage) return;

      const rect = stage.getBoundingClientRect();
      openUploadDialog(file, event.clientX - rect.left, event.clientY - rect.top);
    },
    [openUploadDialog],
  );

  const handleConfirmUpload = useCallback(
    async (docType: DocumentTypeValue) => {
      if (!pendingUpload) return;

      const document = await uploadDocument(pendingUpload.file, docType);
      if (!document) return;

      const now = new Date().toISOString();
      addElement({
        id: createElementId(),
        workspaceId: workspace.id,
        type: "document",
        posX: pendingUpload.worldX,
        posY: pendingUpload.worldY,
        payload: {
          kind: "document",
          documentId: document.id,
          fileName: document.fileName,
          fileKind: document.fileKind,
          docType: document.docType,
          pageCount: document.pageCount,
          chunkCount: document.chunkCount,
        },
        createdAt: now,
        updatedAt: now,
      });
      setPendingUpload(null);
    },
    [addElement, pendingUpload, uploadDocument, workspace.id],
  );

  const getNextTaskPosition = useCallback(() => {
    const center = screenToWorld(
      stageSize.width / 2,
      stageSize.height / 2,
      viewport,
    );
    const stagger = (taskCards.length % 5) * 26;
    return {
      posX: center.x - 158 + stagger,
      posY: center.y - 110 + stagger,
    };
  }, [stageSize.height, stageSize.width, taskCards.length, viewport]);

  const handleGenerateTaskFromDoc = useCallback(
    async (documentId: string, posX: number, posY: number) => {
      const created = await generateAiTask({
        documentId,
        sourceType: "drop",
        posX,
        posY,
      });
      if (created) {
        setSelectedId(created.id);
        setActiveTool("select");
      } else {
        setIsKarsaAiOpen(true);
      }
    },
    [generateAiTask],
  );

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-zinc-50 select-none">
      {/* Minimal Top Bar */}
      <header className="z-30 flex items-center justify-between gap-2 border-b border-zinc-200/80 bg-white px-3 py-2.5 sm:px-4">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
          <Link
            href="/dashboard"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-zinc-200 px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 sm:h-8"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Dashboard</span>
          </Link>

          <div className="h-4 w-px shrink-0 bg-zinc-200" aria-hidden="true" />

          <div className="min-w-0 flex-1">
            {isEditingTitle && isCreator ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void commitWorkspaceTitle();
                }}
              >
                <input
                  type="text"
                  autoFocus
                  maxLength={100}
                  value={draftWorkspaceTitle}
                  onChange={(event) =>
                    setDraftWorkspaceTitle(event.target.value)
                  }
                  onBlur={() => void commitWorkspaceTitle()}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") {
                      setDraftWorkspaceTitle(workspaceTitle);
                      setIsEditingTitle(false);
                    }
                  }}
                  aria-label="Judul kanvas"
                  className="h-7 w-44 rounded-md border border-indigo-500 bg-white px-2 text-sm font-semibold text-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-600/15 sm:w-64"
                />
              </form>
            ) : isCreator ? (
              <button
                type="button"
                onClick={() => {
                  setDraftWorkspaceTitle(workspaceTitle);
                  setIsEditingTitle(true);
                }}
                title="Klik untuk ubah nama kanvas"
                className="group flex max-w-full cursor-pointer items-center gap-1.5 rounded-md px-1 -ml-1 text-left transition-colors hover:bg-zinc-100"
              >
                <h1 className="truncate text-sm font-semibold text-zinc-900">
                  {workspaceTitle}
                </h1>
                <Pencil className="h-3 w-3 shrink-0 text-zinc-400 opacity-0 transition-opacity group-hover:opacity-100" />
              </button>
            ) : (
              <h1 className="truncate text-sm font-semibold text-zinc-900">
                {workspaceTitle}
              </h1>
            )}
            <div className="flex items-center gap-2 text-[11px] text-zinc-500">
              <span className="truncate">{user.name}</span>
              <span aria-hidden="true">·</span>
              <span
                className={`inline-flex shrink-0 items-center gap-1 ${
                  combinedSaveStatus === "error"
                    ? "text-red-600"
                    : combinedSaveStatus === "saving"
                      ? "text-zinc-500"
                      : "text-emerald-700"
                }`}
              >
                {combinedSaveStatus === "saving" && (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                )}
                {combinedSaveStatus === "saved" && (
                  <>
                    <Check className="h-3 w-3" />
                    <span>Tersimpan</span>
                  </>
                )}
                {combinedSaveStatus === "error" && (
                  <>
                    <AlertCircle className="h-3 w-3" />
                    <span>Gagal simpan</span>
                  </>
                )}
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span
            title={`${workspace.memberCount} anggota bergabung`}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium tabular-nums text-zinc-600"
          >
            <Users className="h-3.5 w-3.5 text-zinc-400" />
            <span>{workspace.memberCount}</span>
          </span>
          <ShareLinkButton shareToken={workspace.shareToken} />
        </div>
      </header>

      {/* Main Canvas Area Container */}
      <div
        onDragOver={handleFileDragOver}
        onDragLeave={handleFileDragLeave}
        onDrop={handleFileDrop}
        className="relative flex-1 overflow-hidden"
      >
        {/* Infinite Canvas Interactive Surface */}
        <div
          ref={stageRef}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerUp}
          className={`absolute inset-0 overflow-hidden touch-none ${stageCursorClass}`}
          style={{
            backgroundImage:
              "radial-gradient(circle, rgba(161, 161, 170, 0.34) 1px, transparent 1px)",
            backgroundSize: `${gridSpacing}px ${gridSpacing}px`,
            backgroundPosition: `${viewport.x}px ${viewport.y}px`,
          }}
        >
          {/* HTML5 2D Canvas for smooth freehand strokes */}
          <canvas
            ref={canvasRef}
            className="pointer-events-none absolute inset-0 h-full w-full"
          />

          {/* World-Transformed Layer for Sticky Notes & Text Elements */}
          <div
            style={{
              transform: `translate3d(${viewport.x}px, ${viewport.y}px, 0) scale(${viewport.zoom})`,
              transformOrigin: "0 0",
            }}
            className="pointer-events-none absolute top-0 left-0 h-0 w-0"
          >
            {elements.map((element) => {
              if (element.payload.kind === "sticky") {
                return (
                  <div key={element.id} className="pointer-events-auto">
                    <StickyNoteNode
                      element={element}
                      payload={element.payload}
                      isSelected={selectedId === element.id}
                      isInteractive={effectiveTool === "select"}
                      isEraser={effectiveTool === "eraser"}
                      autoFocus={newlyCreatedId === element.id}
                      onSelect={() => {
                        setSelectedId(element.id);
                        if (newlyCreatedId === element.id) {
                          setNewlyCreatedId(null);
                        }
                      }}
                      onStartDrag={(event) =>
                        startNodeDrag("element", element, event)
                      }
                      onChangePayload={(next) =>
                        updateElementPayload(element.id, next)
                      }
                      onDelete={() => removeElementById(element.id)}
                    />
                  </div>
                );
              }

              if (element.payload.kind === "text") {
                return (
                  <div key={element.id} className="pointer-events-auto">
                    <TextElementNode
                      element={element}
                      payload={element.payload}
                      isSelected={selectedId === element.id}
                      isInteractive={effectiveTool === "select"}
                      isEraser={effectiveTool === "eraser"}
                      autoFocus={newlyCreatedId === element.id}
                      onSelect={() => {
                        setSelectedId(element.id);
                        if (newlyCreatedId === element.id) {
                          setNewlyCreatedId(null);
                        }
                      }}
                      onStartDrag={(event) =>
                        startNodeDrag("element", element, event)
                      }
                      onChangePayload={(next) =>
                        updateElementPayload(element.id, next)
                      }
                      onDelete={() => removeElementById(element.id)}
                    />
                  </div>
                );
              }

              if (element.payload.kind === "document") {
                const docPayload = element.payload;
                return (
                  <div key={element.id} className="pointer-events-auto">
                    <DocumentNode
                      element={element}
                      payload={docPayload}
                      workspaceId={workspace.id}
                      isSelected={selectedId === element.id}
                      isInteractive={effectiveTool === "select"}
                      isGeneratingTask={
                        generatingDocId === docPayload.documentId
                      }
                      onSelect={() => setSelectedId(element.id)}
                      onStartDrag={(event) =>
                        startNodeDrag("element", element, event)
                      }
                      onGenerateTask={() =>
                        void handleGenerateTaskFromDoc(
                          docPayload.documentId,
                          element.posX + 300,
                          element.posY,
                        )
                      }
                      onDelete={() => removeElementById(element.id)}
                    />
                  </div>
                );
              }

              return null;
            })}

            {taskCards.map((taskCard) => (
              <div key={taskCard.id} className="pointer-events-auto">
                <TaskCardNode
                  taskCard={taskCard}
                  isSelected={selectedId === taskCard.id}
                  isInteractive={effectiveTool === "select"}
                  onSelect={() => setSelectedId(taskCard.id)}
                  onStartDrag={(event) => startNodeDrag("task", taskCard, event)}
                  onUpdate={(patch) => void updateTask(taskCard.id, patch)}
                  onDelete={() => {
                    if (selectedId === taskCard.id) {
                      setSelectedId(null);
                    }
                    void deleteTask(taskCard.id);
                  }}
                />
              </div>
            ))}
          </div>

          {/* Non-intrusive Empty Canvas Hint */}
          {elements.length === 0 && taskCards.length === 0 && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 pb-16 sm:pb-0">
              <div className="max-w-xs text-center">
                <p className="text-sm font-medium text-zinc-500">
                  Kanvas masih kosong
                </p>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  Pilih alat{" "}
                  <span className="font-medium text-zinc-600">Coret (P)</span>,{" "}
                  <span className="font-medium text-zinc-600">Teks (T)</span>,
                  atau{" "}
                  <span className="font-medium text-zinc-600">
                    Sticky Note (S)
                  </span>{" "}
                  untuk mulai. Scroll untuk zoom, geser ruang kosong untuk pan.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Responsive Floating Toolbar (outside stageRef so pointer capture never blocks clicks) */}
        <CanvasToolbar
          activeTool={effectiveTool}
          onSelectTool={(tool) => {
            setActiveTool(tool);
            if (tool !== "select") {
              setSelectedId(null);
            }
          }}
          inkColor={inkColor}
          onChangeInkColor={setInkColor}
          strokeWidth={strokeWidth}
          onChangeStrokeWidth={setStrokeWidth}
          stickyColor={stickyColor}
          onChangeStickyColor={setStickyColor}
          textSize={textSize}
          onChangeTextSize={setTextSize}
          canUndo={undoStack.length > 0}
          canRedo={redoStack.length > 0}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onUploadClick={() => fileInputRef.current?.click()}
          onKarsaAiClick={() => {
            clearTaskError();
            setIsKarsaAiOpen(true);
          }}
        />

        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_FILE_INPUT}
          onChange={handleFileInputChange}
          className="hidden"
          tabIndex={-1}
          aria-hidden="true"
        />

        {isFileDragOver && (
          <div className="pointer-events-none absolute inset-3 z-30 flex items-center justify-center rounded-2xl border-2 border-dashed border-indigo-400 bg-indigo-50/60">
            <p className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-indigo-700 shadow-xs">
              Lepas file di sini untuk mengunggah (PDF atau teks)
            </p>
          </div>
        )}

        {pendingUpload && (
          <DocumentUploadDialog
            file={pendingUpload.file}
            isUploading={isUploading}
            error={uploadError}
            onCancel={() => setPendingUpload(null)}
            onConfirm={handleConfirmUpload}
          />
        )}

        {isKarsaAiOpen && (
          <KarsaAiDialog
            documents={selectableDocs}
            isSubmitting={isTaskGenerating}
            error={taskError}
            onClearError={clearTaskError}
            onClose={() => setIsKarsaAiOpen(false)}
            onGenerateAi={async (input) => {
              const pos = getNextTaskPosition();
              const created = await generateAiTask({
                ...input,
                sourceType: input.documentId ? "drop" : "manual",
                ...pos,
              });
              if (created) {
                setSelectedId(created.id);
                setActiveTool("select");
                setIsKarsaAiOpen(false);
              }
            }}
            onCreateManual={async (input) => {
              const pos = getNextTaskPosition();
              const created = await createManualTask({ ...input, ...pos });
              if (created) {
                setSelectedId(created.id);
                setActiveTool("select");
                setIsKarsaAiOpen(false);
              }
            }}
          />
        )}

        {/* Zoom Controls Pill */}
        <div
          onPointerDown={(event) => event.stopPropagation()}
          className="absolute top-3 right-3 z-20 flex items-center gap-0.5 rounded-xl border border-zinc-200 bg-white/95 p-1 shadow-xs backdrop-blur-xs sm:top-auto sm:right-4 sm:bottom-4"
        >
          <button
            type="button"
            onClick={() => handleZoomStep(-1)}
            title="Perkecil (Ctrl+-)"
            aria-label="Perkecil zoom"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleResetZoom100}
            title="Reset zoom ke 100% (Ctrl+0)"
            className="h-8 min-w-[52px] cursor-pointer rounded-lg px-2 text-xs font-medium tabular-nums text-zinc-700 transition-colors hover:bg-zinc-100"
          >
            {Math.round(viewport.zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => handleZoomStep(1)}
            title="Perbesar (Ctrl++)"
            aria-label="Perbesar zoom"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleFitToContent}
            title="Sesuaikan seluruh isi kanvas (F)"
            aria-label="Sesuaikan isi kanvas"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
