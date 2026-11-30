"use client";

import {
  AlertCircle,
  ArrowLeft,
  Check,
  Columns3,
  Copy,
  Eye,
  LayoutGrid,
  Loader2,
  Lock,
  Pencil,
  Share2,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent as ReactDragEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { getUserInitials } from "@/lib/format";
import { useI18n } from "@/lib/i18n/context";
import type { SessionUser } from "@/modules/auth/auth.schema";
import { ShareWorkspaceModal } from "@/modules/workspaces/components/ShareWorkspaceModal";
import type {
  WorkspaceMemberSummary,
  WorkspaceSummary,
} from "@/modules/workspaces/workspaces.schema";
import {
  buildCanvasBackgroundStyle,
  cycleCanvasBgPattern,
  DEFAULT_STICKY_HEIGHT,
  DEFAULT_STICKY_WIDTH,
  HIGHLIGHTER_COLORS,
  HIGHLIGHTER_OPACITY,
  HIGHLIGHTER_WIDTH,
  INK_COLORS,
  ZOOM_STEP,
  type CanvasBgPattern,
  type CanvasTool,
  type EraserMode,
} from "../canvas.constants";
import {
  copyWorkspaceMarkdown,
  exportCanvasToPng,
  exportWorkspaceToMarkdown,
  exportWorkspaceToPdfPrint,
} from "../canvas.export";
import {
  clampZoom,
  computeContentBounds,
  drawConnectorArrow,
  drawStrokePath,
  findConnectableNodeAtPoint,
  findConnectableNodeBoundsById,
  getElementBounds,
  getNextSideBySideOrigin,
  getTaskCardBounds,
  hitTestConnectorEndpoints,
  hitTestStroke,
  rectsIntersect,
  resolveConnectorEndpoints,
  screenToWorld,
  type TaskCardBoundInput,
  type ViewportState,
} from "../canvas.geometry";
import type {
  CanvasElementItem,
  ConnectorArrowHeads,
  ConnectorCurve,
  ConnectorLineStyle,
  ConnectorPayload,
  StickyColor,
  StickyPayload,
  StickyVariant,
  StrokePayload,
  TextPayload,
} from "../canvas.schema";
import {
  buildCanvasTemplateElements,
  getCanvasTemplateList,
  type CanvasTemplateId,
} from "../canvas.templates";
import {
  useCanvasPersistence,
  type SaveStatus,
} from "../hooks/useCanvasPersistence";
import { DocumentUploadDialog } from "@/modules/documents/components/DocumentUploadDialog";
import type { DocumentTypeValue } from "@/modules/documents/documents.constants";
import { ACCEPTED_FILE_INPUT } from "@/modules/documents/documents.constants";
import { useDocumentUpload } from "@/modules/documents/hooks/useDocumentUpload";
import {
  KarsaAiPanel,
  type SelectableWorkspaceDoc,
} from "@/modules/ai/components/KarsaAiPanel";
import { useCanvasAgent } from "@/modules/ai/hooks/useCanvasAgent";
import { LiveCursorsOverlay } from "@/modules/realtime/components/LiveCursorsOverlay";
import { useWorkspaceRealtime } from "@/modules/realtime/hooks/useWorkspaceRealtime";
import type { RemoteLiveStroke } from "@/modules/realtime/realtime.schema";
import { ManualTaskDialog } from "@/modules/tasks/components/ManualTaskDialog";
import { TaskBoardView } from "@/modules/tasks/components/TaskBoardView";
import { TaskCardNode } from "@/modules/tasks/components/TaskCardNode";
import {
  useTaskCards,
  type TaskPatchPayload,
} from "@/modules/tasks/hooks/useTaskCards";
import type { TaskCardItem } from "@/modules/tasks/tasks.schema";
import {
  getBoardTemplateById,
  type BoardTemplateId,
} from "@/modules/tasks/tasks.templates";
import { CanvasContextMenu } from "./CanvasContextMenu";
import { CanvasToolbar } from "./CanvasToolbar";
import { CanvasZoomControls } from "./CanvasZoomControls";
import { ConnectorStyleControls } from "./ConnectorStyleControls";
import { CustomColorSwatch } from "./CustomColorSwatch";
import { DocumentNode } from "./DocumentNode";
import { StickyNoteNode } from "./StickyNoteNode";
import { TEMPLATE_ICON_MAP } from "./TemplateThumbnail";
import { TextElementNode } from "./TextElementNode";

interface InfiniteCanvasStageProps {
  workspace: WorkspaceSummary;
  user: SessionUser;
  members: WorkspaceMemberSummary[];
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
  strokeId: string;
  points: number[];
  color: string;
  strokeWidth: number;
  opacity: number;
}

interface ActiveConnector {
  fromElementId?: string;
  toElementId?: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  curve: ConnectorCurve;
  lineStyle: ConnectorLineStyle;
  arrowHeads: ConnectorArrowHeads;
}

interface DragConnectorEndpointState {
  connectorId: string;
  endpoint: "start" | "end";
}

interface MarqueeScreenBox {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}

interface DragNodeItem {
  kind: "element" | "task";
  id: string;
  originPosX: number;
  originPosY: number;
  latestPosX: number;
  latestPosY: number;
}

interface DragNodeState {
  startClientX: number;
  startClientY: number;
  items: DragNodeItem[];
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
  members,
  initialElements,
  initialTaskCards,
}: InfiniteCanvasStageProps) {
  const router = useRouter();
  const { locale, t } = useI18n();
  const canvasTemplates = useMemo(
    () => getCanvasTemplateList(locale),
    [locale],
  );
  const [workspaceMeta, setWorkspaceMeta] =
    useState<WorkspaceSummary>(workspace);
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
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [marqueeBox, setMarqueeBox] = useState<MarqueeScreenBox | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [bgPattern, setBgPattern] = useState<CanvasBgPattern>("grid");
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [markdownCopied, setMarkdownCopied] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isMembersOpen, setIsMembersOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);
  const [snapTargetNodeId, setSnapTargetNodeId] = useState<string | null>(null);
  const [newlyCreatedId, setNewlyCreatedId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"canvas" | "board">("canvas");
  const [isKarsaAiOpen, setIsKarsaAiOpen] = useState(false);
  const [agentDocumentId, setAgentDocumentId] = useState("");
  const [isManualTaskOpen, setIsManualTaskOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    worldX: number;
    worldY: number;
    selectedText: string;
  } | null>(null);
  const [hasClipboard, setHasClipboard] = useState(false);

  const clipboardRef = useRef<{
    elements: CanvasElementItem[];
    taskCards: TaskCardItem[];
    pasteCount: number;
  } | null>(null);
  const [pendingUpload, setPendingUpload] = useState<{
    file: File;
    worldX: number;
    worldY: number;
  } | null>(null);
  const [isFileDragOver, setIsFileDragOver] = useState(false);

  const [inkColor, setInkColor] = useState<string>(INK_COLORS[0].hex);
  const [highlighterColor, setHighlighterColor] = useState<string>(
    HIGHLIGHTER_COLORS[0].hex,
  );
  const [highlighterWidth, setHighlighterWidth] =
    useState<number>(HIGHLIGHTER_WIDTH);
  const [strokeWidth, setStrokeWidth] = useState<number>(4);
  const [stickyColor, setStickyColor] = useState<StickyColor>("amber");
  const [stickyVariant, setStickyVariant] = useState<StickyVariant>("classic");
  const [textSize, setTextSize] = useState<number>(20);
  const [connectorCurve, setConnectorCurve] =
    useState<ConnectorCurve>("straight");
  const [connectorLineStyle, setConnectorLineStyle] =
    useState<ConnectorLineStyle>("solid");
  const [connectorArrowHeads, setConnectorArrowHeads] =
    useState<ConnectorArrowHeads>("end");
  const [eraserMode, setEraserMode] = useState<EraserMode>("all");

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
  const connectorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStrokeRef = useRef<ActiveStroke | null>(null);
  const remoteLiveStrokesRef = useRef(new Map<string, RemoteLiveStroke>());
  const renderStrokesCanvasRef = useRef<() => void>(() => {});
  const lastDragEmitAtRef = useRef(0);
  const activeConnectorRef = useRef<ActiveConnector | null>(null);
  const dragConnectorEndpointRef = useRef<DragConnectorEndpointState | null>(
    null,
  );
  const marqueeRef = useRef<MarqueeScreenBox | null>(null);
  const panStateRef = useRef<PanState | null>(null);
  const dragNodeRef = useRef<DragNodeState | null>(null);
  const isErasingRef = useRef(false);
  const activePointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchStateRef = useRef<PinchState | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const elementsRef = useRef(elements);
  const viewportRef = useRef(viewport);
  const stageSizeRef = useRef(stageSize);
  const selectedIdsRef = useRef(selectedIds);

  useEffect(() => {
    const cleanTitle = workspaceTitle.trim();
    document.title = cleanTitle ? `${cleanTitle} — SpaceKarsa` : "SpaceKarsa";
  }, [workspaceTitle]);

  useEffect(() => {
    selectedIdsRef.current = selectedIds;
  }, [selectedIds]);

  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const selectSingle = useCallback((id: string | null) => {
    setSelectedIds(id ? [id] : []);
  }, []);

  const toggleSelectId = useCallback((id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }, []);

  // Sync browser Fullscreen API state (e.g., when user presses Escape)
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if browser blocks fullscreen in embedded/unsupported context
    }
  }, []);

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
    appendTaskCards,
    replaceTaskCards,
    applyRemoteTaskUpdate,
    applyRemoteTaskDelete,
    updateTaskLocalPosition,
    updateTask,
    deleteTask,
  } = useTaskCards(workspace.id, initialTaskCards);

  const {
    connectionStatus: realtimeStatus,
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
  } = useWorkspaceRealtime(workspace.id, {
    onRemoteElementCreate: (incoming) => {
      remoteLiveStrokesRef.current.delete(incoming.id);
      setElements((prev) =>
        prev.some((el) => el.id === incoming.id) ? prev : [...prev, incoming],
      );
    },
    onRemoteElementUpdate: (evt) => {
      setElements((prev) =>
        prev.map((el) =>
          el.id === evt.elementId
            ? {
                ...el,
                ...(evt.posX !== undefined ? { posX: evt.posX } : {}),
                ...(evt.posY !== undefined ? { posY: evt.posY } : {}),
                ...(evt.payload !== undefined ? { payload: evt.payload } : {}),
                updatedAt: new Date().toISOString(),
              }
            : el,
        ),
      );
    },
    onRemoteElementDelete: (elementId) => {
      setElements((prev) => prev.filter((el) => el.id !== elementId));
      setSelectedIds((prev) => prev.filter((id) => id !== elementId));
    },
    onRemoteTaskCreate: (taskCard) => {
      appendTaskCards([taskCard]);
    },
    onRemoteTaskUpdate: (evt) => {
      applyRemoteTaskUpdate(evt.taskId, evt.patch);
    },
    onRemoteTaskDelete: (taskId) => {
      applyRemoteTaskDelete(taskId);
      setSelectedIds((prev) => prev.filter((id) => id !== taskId));
    },
    onRemoteWorkspaceTitle: (nextTitle) => {
      setWorkspaceTitle(nextTitle);
      setDraftWorkspaceTitle(nextTitle);
    },
    onRemoteSyncBatch: (batch) => {
      if (batch.elements.length > 0) {
        setElements((prev) => {
          const existing = new Set(prev.map((el) => el.id));
          const unique = batch.elements.filter((el) => !existing.has(el.id));
          return unique.length > 0 ? [...prev, ...unique] : prev;
        });
      }
      if (batch.taskCards.length > 0) {
        appendTaskCards(batch.taskCards);
      }
    },
    onRemoteStrokeLive: (stroke) => {
      remoteLiveStrokesRef.current.set(stroke.strokeId, stroke);
      renderStrokesCanvasRef.current();
    },
    onRemoteStrokeLiveEnd: (strokeId) => {
      if (remoteLiveStrokesRef.current.delete(strokeId)) {
        renderStrokesCanvasRef.current();
      }
    },
    onRemoteSocketLeave: (socketId) => {
      let changed = false;
      for (const [id, liveStroke] of remoteLiveStrokesRef.current.entries()) {
        if (liveStroke.socketId === socketId) {
          remoteLiveStrokesRef.current.delete(id);
          changed = true;
        }
      }
      if (changed) {
        renderStrokesCanvasRef.current();
      }
    },
  });

  const [syncedMembers, setSyncedMembers] = useState<
    WorkspaceMemberSummary[] | null
  >(null);

  const workspaceMembers = useMemo<WorkspaceMemberSummary[]>(() => {
    const base = syncedMembers ?? members;
    if (onlineUsers.length === 0) return base;
    const byId = new Map(base.map((m) => [m.userId, m]));
    for (const online of onlineUsers) {
      if (!byId.has(online.userId)) {
        byId.set(online.userId, {
          userId: online.userId,
          name: online.name,
          email: null,
          avatarUrl: online.avatarUrl,
          accessRole: "collaborator",
        });
      }
    }
    return Array.from(byId.values());
  }, [members, onlineUsers, syncedMembers]);

  const onlineUserIdSet = useMemo(
    () => new Set(onlineUsers.map((u) => u.userId)),
    [onlineUsers],
  );

  const syncUpdateTask = useCallback(
    async (taskId: string, patch: TaskPatchPayload) => {
      emitTaskUpdate(taskId, patch);
      await updateTask(taskId, patch);
    },
    [emitTaskUpdate, updateTask],
  );

  const syncDeleteTask = useCallback(
    async (taskId: string) => {
      emitTaskDelete(taskId);
      await deleteTask(taskId);
    },
    [deleteTask, emitTaskDelete],
  );

  const {
    messages: agentMessages,
    isRunning: isAgentRunning,
    error: agentError,
    clearError: clearAgentError,
    resetConversation: resetAgentConversation,
    markMessagePinned,
    runPrompt: runCanvasAgentPrompt,
  } = useCanvasAgent(workspace.id);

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

  const combinedSaveStatusRef = useRef<SaveStatus>(combinedSaveStatus);
  const isEditingTitleRef = useRef(isEditingTitle);
  const isResyncingRef = useRef(false);
  const prevRealtimeStatusRef = useRef(realtimeStatus);

  useEffect(() => {
    combinedSaveStatusRef.current = combinedSaveStatus;
  }, [combinedSaveStatus]);

  useEffect(() => {
    isEditingTitleRef.current = isEditingTitle;
  }, [isEditingTitle]);

  const isInteractionBusy = useCallback(
    () =>
      combinedSaveStatusRef.current === "saving" ||
      Boolean(activeStrokeRef.current) ||
      Boolean(dragNodeRef.current) ||
      Boolean(activeConnectorRef.current) ||
      Boolean(dragConnectorEndpointRef.current) ||
      isEditableTarget(document.activeElement),
    [],
  );

  const resyncWorkspaceFromServer = useCallback(async () => {
    if (isResyncingRef.current || isInteractionBusy()) {
      return;
    }

    isResyncingRef.current = true;
    try {
      const [metaRes, elementsRes, tasksRes] = await Promise.all([
        fetch(`/api/workspaces/${workspace.id}`, { cache: "no-store" }),
        fetch(`/api/workspaces/${workspace.id}/elements`, {
          cache: "no-store",
        }),
        fetch(`/api/workspaces/${workspace.id}/tasks`, { cache: "no-store" }),
      ]);

      // Skip applying stale snapshot if user started interacting while request was in flight
      if (isInteractionBusy()) {
        return;
      }

      if (metaRes.ok) {
        const metaBody = (await metaRes.json()) as {
          ok: boolean;
          data?: {
            workspace?: WorkspaceSummary;
            members?: WorkspaceMemberSummary[];
          };
        };
        if (metaBody.ok && metaBody.data) {
          if (metaBody.data.workspace) {
            setWorkspaceMeta(metaBody.data.workspace);
          }
          const serverTitle = metaBody.data.workspace?.title;
          if (serverTitle && !isEditingTitleRef.current) {
            setWorkspaceTitle(serverTitle);
            setDraftWorkspaceTitle(serverTitle);
          }
          if (Array.isArray(metaBody.data.members)) {
            setSyncedMembers(metaBody.data.members);
          }
        }
      }

      if (elementsRes.ok) {
        const elementsBody = (await elementsRes.json()) as {
          ok: boolean;
          data?: { elements?: CanvasElementItem[] };
        };
        if (elementsBody.ok && Array.isArray(elementsBody.data?.elements)) {
          setElements(elementsBody.data.elements);
        }
      }

      if (tasksRes.ok) {
        const tasksBody = (await tasksRes.json()) as {
          ok: boolean;
          data?: { taskCards?: TaskCardItem[] };
        };
        if (tasksBody.ok && Array.isArray(tasksBody.data?.taskCards)) {
          replaceTaskCards(tasksBody.data.taskCards);
        }
      }
    } catch {
      // Ignore transient network errors; next reconnect/focus will retry
    } finally {
      isResyncingRef.current = false;
    }
  }, [isInteractionBusy, replaceTaskCards, workspace.id]);

  // Resync from DB when Socket.io reconnects after being offline
  useEffect(() => {
    const prevStatus = prevRealtimeStatusRef.current;
    prevRealtimeStatusRef.current = realtimeStatus;
    if (prevStatus === "offline" && realtimeStatus === "connected") {
      void resyncWorkspaceFromServer();
    }
  }, [realtimeStatus, resyncWorkspaceFromServer]);

  // Fallback auto-sync when tab refocuses or when realtime socket is offline
  useEffect(() => {
    const handleTabReturn = () => {
      if (
        document.visibilityState === "visible" &&
        realtimeStatus !== "connected"
      ) {
        void resyncWorkspaceFromServer();
      }
    };

    window.addEventListener("focus", handleTabReturn);
    document.addEventListener("visibilitychange", handleTabReturn);

    let pollId: number | null = null;
    if (realtimeStatus === "offline") {
      pollId = window.setInterval(() => {
        if (document.visibilityState === "visible") {
          void resyncWorkspaceFromServer();
        }
      }, 12_000);
    }

    return () => {
      window.removeEventListener("focus", handleTabReturn);
      document.removeEventListener("visibilitychange", handleTabReturn);
      if (pollId !== null) {
        window.clearInterval(pollId);
      }
    };
  }, [realtimeStatus, resyncWorkspaceFromServer]);

  const isCreator = workspaceMeta.accessRole === "creator";
  const isReadOnly = workspaceMeta.accessRole === "viewer";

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
      emitWorkspaceTitle(trimmed);
    } catch {
      setWorkspaceTitle(previousTitle);
      setDraftWorkspaceTitle(previousTitle);
      setTitleSaveStatus("error");
    }
  }, [draftWorkspaceTitle, emitWorkspaceTitle, workspace.id, workspaceTitle]);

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

  const effectiveTool: CanvasTool =
    isReadOnly || isSpaceHeld ? "pan" : activeTool;

  const strokes = useMemo(
    () =>
      elements.filter(
        (el): el is CanvasElementItem & { payload: StrokePayload } =>
          el.payload.kind === "stroke",
      ),
    [elements],
  );

  const connectors = useMemo(
    () =>
      elements.filter(
        (el): el is CanvasElementItem & { payload: ConnectorPayload } =>
          el.payload.kind === "connector",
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
      emitElementCreate(element);
      void persistCreate(element);
    },
    [emitElementCreate, persistCreate, pushHistory],
  );

  const removeElementById = useCallback(
    (elementId: string, recordHistory = true) => {
      const removed = elementsRef.current.find((item) => item.id === elementId);
      setElements((prev) => prev.filter((item) => item.id !== elementId));

      setSelectedIds((prev) =>
        prev.includes(elementId)
          ? prev.filter((item) => item !== elementId)
          : prev,
      );

      if (removed && recordHistory && removed.payload.kind !== "document") {
        pushHistory({ type: "delete", element: removed });
      }
      emitElementDelete(elementId);
      void persistDelete(elementId);
    },
    [emitElementDelete, persistDelete, pushHistory],
  );

  const updateElementPayload = useCallback(
    (
      elementId: string,
      nextPayload: StickyPayload | TextPayload | ConnectorPayload,
      debounceMs = 350,
    ) => {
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
      emitElementUpdate(elementId, { payload: nextPayload });
      persistUpdate(elementId, { payload: nextPayload }, debounceMs);
    },
    [emitElementUpdate, persistUpdate],
  );

  const handleUndo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setRedoStack((r) => [...r, last]);

      if (last.type === "create") {
        setElements((els) => els.filter((el) => el.id !== last.element.id));
        setSelectedIds((sel) => sel.filter((id) => id !== last.element.id));
        emitElementDelete(last.element.id);
        void persistDelete(last.element.id);
      } else if (last.type === "delete") {
        setElements((els) => [...els, last.element]);
        emitElementCreate(last.element);
        void persistCreate(last.element);
      } else if (last.type === "move") {
        setElements((els) =>
          els.map((el) =>
            el.id === last.elementId
              ? { ...el, posX: last.from.posX, posY: last.from.posY }
              : el,
          ),
        );
        emitElementUpdate(last.elementId, last.from);
        persistUpdate(last.elementId, last.from, 0);
      }

      return prev.slice(0, -1);
    });
  }, [
    emitElementCreate,
    emitElementDelete,
    emitElementUpdate,
    persistCreate,
    persistDelete,
    persistUpdate,
  ]);

  const handleRedo = useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[prev.length - 1];
      setUndoStack((u) => [...u, next]);

      if (next.type === "create") {
        setElements((els) => [...els, next.element]);
        emitElementCreate(next.element);
        void persistCreate(next.element);
      } else if (next.type === "delete") {
        setElements((els) => els.filter((el) => el.id !== next.element.id));
        setSelectedIds((sel) => sel.filter((id) => id !== next.element.id));
        emitElementDelete(next.element.id);
        void persistDelete(next.element.id);
      } else if (next.type === "move") {
        setElements((els) =>
          els.map((el) =>
            el.id === next.elementId
              ? { ...el, posX: next.to.posX, posY: next.to.posY }
              : el,
          ),
        );
        emitElementUpdate(next.elementId, next.to);
        persistUpdate(next.elementId, next.to, 0);
      }

      return prev.slice(0, -1);
    });
  }, [
    emitElementCreate,
    emitElementDelete,
    emitElementUpdate,
    persistCreate,
    persistDelete,
    persistUpdate,
  ]);

  const taskCardBoundsList = useMemo<TaskCardBoundInput[]>(
    () =>
      taskCards.map((card) => ({
        id: card.id,
        posX: card.posX,
        posY: card.posY,
        subtasksCount: card.subtasks.length,
      })),
    [taskCards],
  );

  // Render connectors on bottom canvas (behind cards) and strokes/stabilo on top canvas (above cards)
  const renderStrokesCanvas = useCallback(() => {
    const strokeCanvas = canvasRef.current;
    const connCanvas = connectorCanvasRef.current;
    if (!strokeCanvas || !connCanvas) return;

    const dpr = window.devicePixelRatio || 1;
    const targetWidth = Math.floor(stageSize.width * dpr);
    const targetHeight = Math.floor(stageSize.height * dpr);

    const prepareContext = (el: HTMLCanvasElement) => {
      if (el.width !== targetWidth || el.height !== targetHeight) {
        el.width = targetWidth;
        el.height = targetHeight;
      }
      const ctx = el.getContext("2d");
      if (!ctx) return null;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.setTransform(
        dpr * viewport.zoom,
        0,
        0,
        dpr * viewport.zoom,
        dpr * viewport.x,
        dpr * viewport.y,
      );
      return ctx;
    };

    const strokeCtx = prepareContext(strokeCanvas);
    if (strokeCtx) {
      for (const stroke of strokes) {
        drawStrokePath(
          strokeCtx,
          stroke.payload.points,
          stroke.payload.color,
          stroke.payload.strokeWidth,
          stroke.payload.opacity ?? 1,
          selectedIdSet.has(stroke.id),
        );
      }

      for (const remoteStroke of remoteLiveStrokesRef.current.values()) {
        drawStrokePath(
          strokeCtx,
          remoteStroke.points,
          remoteStroke.color,
          remoteStroke.strokeWidth,
          remoteStroke.opacity ?? 1,
        );
      }

      const live = activeStrokeRef.current;
      if (live) {
        drawStrokePath(
          strokeCtx,
          live.points,
          live.color,
          live.strokeWidth,
          live.opacity,
        );
      }
    }

    const connCtx = prepareContext(connCanvas);
    if (connCtx) {
      for (const connector of connectors) {
        const resolved = resolveConnectorEndpoints(
          connector.payload,
          elements,
          taskCardBoundsList,
        );
        if (resolved) {
          drawConnectorArrow(
            connCtx,
            resolved.x1,
            resolved.y1,
            resolved.x2,
            resolved.y2,
            connector.payload.color ?? "#4f46e5",
            selectedIdSet.has(connector.id),
            connector.payload.label,
            {
              curve: connector.payload.curve,
              lineStyle: connector.payload.lineStyle,
              arrowHeads: connector.payload.arrowHeads,
            },
          );
        }
      }

      const liveConnector = activeConnectorRef.current;
      if (liveConnector) {
        const resolvedLive = resolveConnectorEndpoints(
          {
            kind: "connector",
            fromElementId: liveConnector.fromElementId,
            toElementId: liveConnector.toElementId,
            x1: liveConnector.x1,
            y1: liveConnector.y1,
            x2: liveConnector.x2,
            y2: liveConnector.y2,
            color: liveConnector.color,
            curve: liveConnector.curve,
            lineStyle: liveConnector.lineStyle,
            arrowHeads: liveConnector.arrowHeads,
          },
          elements,
          taskCardBoundsList,
        );
        if (resolvedLive) {
          drawConnectorArrow(
            connCtx,
            resolvedLive.x1,
            resolvedLive.y1,
            resolvedLive.x2,
            resolvedLive.y2,
            liveConnector.color,
            false,
            undefined,
            {
              curve: liveConnector.curve,
              lineStyle: liveConnector.lineStyle,
              arrowHeads: liveConnector.arrowHeads,
            },
          );
        }
      }
    }
  }, [
    connectors,
    elements,
    selectedIdSet,
    stageSize.height,
    stageSize.width,
    strokes,
    taskCardBoundsList,
    viewport,
  ]);

  useEffect(() => {
    renderStrokesCanvasRef.current = renderStrokesCanvas;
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
    (
      nextZoomOrUpdater: number | ((prevZoom: number) => number),
      screenX: number,
      screenY: number,
    ) => {
      setViewport((prev) => {
        const rawNext =
          typeof nextZoomOrUpdater === "function"
            ? nextZoomOrUpdater(prev.zoom)
            : nextZoomOrUpdater;
        const nextZoom = clampZoom(rawNext);
        if (Math.abs(nextZoom - prev.zoom) < 0.0001) return prev;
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
        (prevZoom) => {
          const steps = prevZoom / ZOOM_STEP;
          const nextStep =
            direction > 0
              ? Math.floor(steps + 0.05) + 1
              : Math.ceil(steps - 0.05) - 1;
          return Math.round(nextStep * ZOOM_STEP * 100) / 100;
        },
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
        id: card.id,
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

  const focusOnCanvasIds = useCallback(
    (
      ids: string[],
      extraElements: CanvasElementItem[] = [],
      extraTaskCards: TaskCardItem[] = [],
    ) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      const mergedElements = [...elementsRef.current, ...extraElements].filter(
        (el) => idSet.has(el.id),
      );
      const mergedTasks = [...taskCardsRef.current, ...extraTaskCards].filter(
        (card) => idSet.has(card.id),
      );

      const bounds = computeContentBounds(
        mergedElements,
        mergedTasks.map((card) => ({
          id: card.id,
          posX: card.posX,
          posY: card.posY,
          subtasksCount: card.subtasks.length,
        })),
      );
      if (!bounds) return;

      const { width, height } = stageSizeRef.current;
      if (width <= 0 || height <= 0) return;

      const rightInset = width >= 640 && isKarsaAiOpen ? 404 : 48;
      const leftInset = width >= 640 ? 84 : 24;
      const topInset = 56;
      const bottomInset = width >= 640 ? 72 : 96;

      const availW = Math.max(160, width - leftInset - rightInset);
      const availH = Math.max(140, height - topInset - bottomInset);
      const contentW = Math.max(1, bounds.maxX - bounds.minX);
      const contentH = Math.max(1, bounds.maxY - bounds.minY);
      const targetZoom = clampZoom(
        Math.min(1.05, availW / contentW, availH / contentH),
      );

      const centerX = (bounds.minX + bounds.maxX) / 2;
      const centerY = (bounds.minY + bounds.maxY) / 2;
      const targetScreenCenterX = leftInset + availW / 2;
      const targetScreenCenterY = topInset + availH / 2;

      setViewport({
        zoom: targetZoom,
        x: targetScreenCenterX - centerX * targetZoom,
        y: targetScreenCenterY - centerY * targetZoom,
      });
    },
    [isKarsaAiOpen],
  );

  const canvasNoteCount = useMemo(
    () =>
      elements.filter(
        (el) =>
          (el.payload.kind === "sticky" || el.payload.kind === "text") &&
          el.payload.content.trim().length > 0,
      ).length,
    [elements],
  );

  const handlePinAgentReplyToCanvas = useCallback(
    (messageId: string, replyText: string) => {
      const visibleCenterScreenX =
        stageSize.width >= 640
          ? (stageSize.width - 390) / 2
          : stageSize.width / 2;
      const world = screenToWorld(
        Math.max(120, visibleCenterScreenX),
        stageSize.height / 2,
        viewport,
      );
      const now = new Date().toISOString();
      const id = createElementId();
      const newSticky: CanvasElementItem = {
        id,
        workspaceId: workspace.id,
        type: "sticky",
        posX: Math.round(world.x - 140),
        posY: Math.round(world.y - 105),
        payload: {
          kind: "sticky",
          content: replyText.slice(0, 1200),
          color: "indigo",
          width: 280,
          height: 210,
        },
        createdAt: now,
        updatedAt: now,
      };
      addElement(newSticky);
      markMessagePinned(messageId);
      selectSingle(id);
      setActiveTool("select");
      focusOnCanvasIds([id], [newSticky]);
    },
    [
      addElement,
      focusOnCanvasIds,
      markMessagePinned,
      selectSingle,
      stageSize.height,
      stageSize.width,
      viewport,
      workspace.id,
    ],
  );

      // Native non-passive wheel listener: stops browser pinch-zoom on Ctrl+wheel
  // and delivers smooth exponential zoom + Shift/trackpad horizontal pan.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const onWheel = (event: WheelEvent) => {
      setContextMenu(null);
      // Allow native vertical scrolling inside overflowing sticky note textareas
      if (
        !(event.ctrlKey || event.metaKey) &&
        event.target instanceof HTMLTextAreaElement &&
        event.target.scrollHeight > event.target.clientHeight + 1
      ) {
        return;
      }

      event.preventDefault();

      const rect = stage.getBoundingClientRect();
      const pointerX = event.clientX - rect.left;
      const pointerY = event.clientY - rect.top;

      // Normalize deltaMode (0: pixel, 1: line, 2: page)
      const scale =
        event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rect.height : 1;
      const dx = event.deltaX * scale;
      const dy = event.deltaY * scale;

      // Pinch-to-zoom (trackpad sets ctrlKey=true) or Ctrl/Cmd + Scroll -> Zoom at cursor
      if (event.ctrlKey || event.metaKey) {
        zoomAtPoint(
          (prevZoom) => prevZoom * Math.exp(-dy * 0.008),
          pointerX,
          pointerY,
        );
        return;
      }

      // 2-finger trackpad scroll / mouse wheel -> Smooth 2D pan (Shift+Wheel pans horizontally)
      const panDx = event.shiftKey && dx === 0 ? dy : dx;
      const panDy = event.shiftKey && dx === 0 ? 0 : dy;
      setViewport((prev) => ({
        ...prev,
        x: prev.x - panDx,
        y: prev.y - panDy,
      }));
    };

    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, [zoomAtPoint]);

  const deleteSelectedItems = useCallback(() => {
    const ids = selectedIdsRef.current;
    if (ids.length === 0) return;

    for (const id of ids) {
      const targetElement = elementsRef.current.find((item) => item.id === id);
      if (targetElement) {
        removeElementById(id);
        continue;
      }

      const targetTask = taskCardsRef.current.find((item) => item.id === id);
      if (targetTask) {
        void syncDeleteTask(targetTask.id);
      }
    }

    setSelectedIds([]);
  }, [removeElementById, syncDeleteTask]);

  const handleClearAllStrokes = useCallback(() => {
    const strokeElements = elementsRef.current.filter(
      (el) => el.payload.kind === "stroke",
    );
    if (strokeElements.length === 0) return;

    const strokeIdSet = new Set(strokeElements.map((el) => el.id));
    setElements((prev) => prev.filter((el) => !strokeIdSet.has(el.id)));
    setSelectedIds((prev) => prev.filter((id) => !strokeIdSet.has(id)));
    for (const stroke of strokeElements) {
      emitElementDelete(stroke.id);
      void persistDelete(stroke.id);
    }
  }, [emitElementDelete, persistDelete]);

  const handleClearEntireCanvas = useCallback(() => {
    const allElements = elementsRef.current;
    const allTasks = taskCardsRef.current;
    if (allElements.length === 0 && allTasks.length === 0) return;

    setElements([]);
    setSelectedIds([]);
    setUndoStack([]);
    setRedoStack([]);
    for (const el of allElements) {
      emitElementDelete(el.id);
      void persistDelete(el.id);
    }
    for (const card of allTasks) {
      void syncDeleteTask(card.id);
    }
  }, [emitElementDelete, persistDelete, syncDeleteTask]);

  const cloneItemsOntoCanvas = useCallback(
    async (
      sourceElements: CanvasElementItem[],
      sourceTasks: TaskCardItem[],
      offsetX: number,
      offsetY: number,
    ) => {
      if (sourceElements.length === 0 && sourceTasks.length === 0) return;

      const now = new Date().toISOString();
      const idMap = new Map<string, string>();
      const newIds: string[] = [];

      // 1. Clone non-connector elements first so connectors can remap node IDs
      const regularElements = sourceElements.filter(
        (el) =>
          el.payload.kind !== "document" && el.payload.kind !== "connector",
      );
      const connectorElements = sourceElements.filter(
        (el) => el.payload.kind === "connector",
      );

      for (const targetEl of regularElements) {
        const nextId = createElementId();
        idMap.set(targetEl.id, nextId);
        let nextPayload = targetEl.payload;

        if (targetEl.payload.kind === "stroke") {
          const shiftedPoints = targetEl.payload.points.map((coord, idx) =>
            idx % 2 === 0 ? coord + offsetX : coord + offsetY,
          );
          nextPayload = { ...targetEl.payload, points: shiftedPoints };
        }

        addElement({
          ...targetEl,
          id: nextId,
          posX: targetEl.posX + offsetX,
          posY: targetEl.posY + offsetY,
          payload: nextPayload,
          createdAt: now,
          updatedAt: now,
        });
        newIds.push(nextId);
      }

      // 2. Clone Task Cards
      for (const targetTask of sourceTasks) {
        const created = await createManualTask({
          title: targetTask.title,
          courseTag: targetTask.courseTag,
          deadline: targetTask.deadline,
          subtasks: targetTask.subtasks.map((sub) => ({
            ...sub,
            id: crypto.randomUUID(),
          })),
          posX: targetTask.posX + offsetX,
          posY: targetTask.posY + offsetY,
        });
        if (created) {
          emitTaskCreate(created);
          idMap.set(targetTask.id, created.id);
          newIds.push(created.id);
        }
      }

      // 3. Clone Connectors, preserving auto-snap links between co-copied nodes
      for (const targetEl of connectorElements) {
        if (targetEl.payload.kind !== "connector") continue;
        const nextId = createElementId();
        const mappedFrom = targetEl.payload.fromElementId
          ? idMap.get(targetEl.payload.fromElementId)
          : undefined;
        const mappedTo = targetEl.payload.toElementId
          ? idMap.get(targetEl.payload.toElementId)
          : undefined;

        const nextPayload: ConnectorPayload = {
          ...targetEl.payload,
          fromElementId: mappedFrom,
          toElementId: mappedTo,
          ...(targetEl.payload.x1 !== undefined
            ? { x1: targetEl.payload.x1 + offsetX }
            : {}),
          ...(targetEl.payload.y1 !== undefined
            ? { y1: targetEl.payload.y1 + offsetY }
            : {}),
          ...(targetEl.payload.x2 !== undefined
            ? { x2: targetEl.payload.x2 + offsetX }
            : {}),
          ...(targetEl.payload.y2 !== undefined
            ? { y2: targetEl.payload.y2 + offsetY }
            : {}),
        };

        addElement({
          ...targetEl,
          id: nextId,
          posX: targetEl.posX + offsetX,
          posY: targetEl.posY + offsetY,
          payload: nextPayload,
          createdAt: now,
          updatedAt: now,
        });
        newIds.push(nextId);
      }

      if (newIds.length > 0) {
        setActiveTool("select");
        setSelectedIds(newIds);
      }
    },
    [addElement, createManualTask, emitTaskCreate],
  );

  const duplicateSelectedItems = useCallback(async () => {
    const ids = selectedIdsRef.current;
    if (ids.length === 0) return;

    const selectedSet = new Set(ids);
    const sourceElements = elementsRef.current.filter(
      (el) => selectedSet.has(el.id) && el.payload.kind !== "document",
    );
    const sourceTasks = taskCardsRef.current.filter((card) =>
      selectedSet.has(card.id),
    );
    await cloneItemsOntoCanvas(sourceElements, sourceTasks, 28, 28);
  }, [cloneItemsOntoCanvas]);

  const copySelectedItems = useCallback(() => {
    const ids = selectedIdsRef.current;
    if (ids.length === 0) return;

    const selectedSet = new Set(ids);
    const copiedElements = elementsRef.current.filter(
      (el) => selectedSet.has(el.id) && el.payload.kind !== "document",
    );
    const copiedTasks = taskCardsRef.current.filter((card) =>
      selectedSet.has(card.id),
    );
    if (copiedElements.length === 0 && copiedTasks.length === 0) return;

    clipboardRef.current = {
      elements: copiedElements,
      taskCards: copiedTasks,
      pasteCount: 0,
    };
    setHasClipboard(true);
  }, []);

  const pasteClipboardItems = useCallback(
    async (targetWorld?: { x: number; y: number }) => {
      const clip = clipboardRef.current;
      if (!clip) return;

      let offsetX = 28;
      let offsetY = 28;

      if (targetWorld) {
        const bounds = computeContentBounds(
          clip.elements,
          clip.taskCards.map((card) => ({
            id: card.id,
            posX: card.posX,
            posY: card.posY,
            subtasksCount: card.subtasks.length,
          })),
        );
        if (bounds) {
          const centerX = (bounds.minX + bounds.maxX) / 2;
          const centerY = (bounds.minY + bounds.maxY) / 2;
          offsetX = Math.round(targetWorld.x - centerX);
          offsetY = Math.round(targetWorld.y - centerY);
        }
      } else {
        const nextCount = clip.pasteCount + 1;
        clipboardRef.current = { ...clip, pasteCount: nextCount };
        offsetX = 28 * nextCount;
        offsetY = 28 * nextCount;
      }

      await cloneItemsOntoCanvas(
        clip.elements,
        clip.taskCards,
        offsetX,
        offsetY,
      );
    },
    [cloneItemsOntoCanvas],
  );

  const nudgeSelectedItems = useCallback(
    (dx: number, dy: number) => {
      const ids = selectedIdsRef.current;
      if (ids.length === 0) return;

      const selectedSet = new Set(ids);
      const movedElements: Array<{ id: string; posX: number; posY: number }> =
        [];

      setElements((prev) =>
        prev.map((el) => {
          if (
            !selectedSet.has(el.id) ||
            el.payload.kind === "stroke" ||
            el.payload.kind === "connector"
          ) {
            return el;
          }
          const nextPosX = el.posX + dx;
          const nextPosY = el.posY + dy;
          movedElements.push({ id: el.id, posX: nextPosX, posY: nextPosY });
          return { ...el, posX: nextPosX, posY: nextPosY };
        }),
      );

      for (const moved of movedElements) {
        emitElementUpdate(moved.id, { posX: moved.posX, posY: moved.posY });
        persistUpdate(moved.id, { posX: moved.posX, posY: moved.posY }, 250);
      }

      for (const card of taskCardsRef.current) {
        if (selectedSet.has(card.id)) {
          void syncUpdateTask(card.id, {
            posX: card.posX + dx,
            posY: card.posY + dy,
          });
        }
      }
    },
    [emitElementUpdate, persistUpdate, syncUpdateTask],
  );

  const bringSelectedToFront = useCallback(() => {
    const ids = selectedIdsRef.current;
    if (ids.length === 0) return;
    const selectedSet = new Set(ids);
    setElements((prev) => {
      const rest = prev.filter((el) => !selectedSet.has(el.id));
      const front = prev.filter((el) => selectedSet.has(el.id));
      return front.length > 0 ? [...rest, ...front] : prev;
    });
  }, []);

  const tidyUpSelectedItems = useCallback(() => {
    const ids = selectedIdsRef.current;
    if (ids.length < 2) return;
    const selectedSet = new Set(ids);

    const movable: Array<{
      kind: "element" | "task";
      id: string;
      x: number;
      y: number;
      w: number;
      h: number;
    }> = [];

    for (const el of elementsRef.current) {
      if (
        !selectedSet.has(el.id) ||
        el.payload.kind === "stroke" ||
        el.payload.kind === "connector"
      ) {
        continue;
      }
      const b = getElementBounds(el);
      if (b) {
        movable.push({
          kind: "element",
          id: el.id,
          x: el.posX,
          y: el.posY,
          w: Math.max(160, b.maxX - b.minX),
          h: Math.max(48, b.maxY - b.minY),
        });
      }
    }

    for (const card of taskCardsRef.current) {
      if (!selectedSet.has(card.id)) continue;
      const b = getTaskCardBounds({
        posX: card.posX,
        posY: card.posY,
        subtasksCount: card.subtasks.length,
      });
      movable.push({
        kind: "task",
        id: card.id,
        x: card.posX,
        y: card.posY,
        w: b.maxX - b.minX,
        h: b.maxY - b.minY,
      });
    }

    if (movable.length < 2) return;

    const originX = Math.min(...movable.map((m) => m.x));
    const originY = Math.min(...movable.map((m) => m.y));
    movable.sort((a, b) =>
      Math.abs(a.y - b.y) > 80 ? a.y - b.y : a.x - b.x,
    );

    const cols = Math.min(3, movable.length);
    const gap = 32;
    const colWidths = Array<number>(cols).fill(0);
    const rowHeights: number[] = [];

    movable.forEach((item, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      colWidths[col] = Math.max(colWidths[col], item.w);
      rowHeights[row] = Math.max(rowHeights[row] ?? 0, item.h);
    });

    const elementMoves = new Map<string, { posX: number; posY: number }>();

    movable.forEach((item, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      let nextX = originX;
      for (let c = 0; c < col; c += 1) nextX += colWidths[c] + gap;
      let nextY = originY;
      for (let r = 0; r < row; r += 1) nextY += rowHeights[r] + gap;

      nextX = Math.round(nextX);
      nextY = Math.round(nextY);

      if (item.kind === "element") {
        elementMoves.set(item.id, { posX: nextX, posY: nextY });
      } else {
        void syncUpdateTask(item.id, { posX: nextX, posY: nextY });
      }
    });

    if (elementMoves.size > 0) {
      setElements((prev) =>
        prev.map((el) => {
          const next = elementMoves.get(el.id);
          return next ? { ...el, posX: next.posX, posY: next.posY } : el;
        }),
      );
      for (const [elId, pos] of elementMoves.entries()) {
        emitElementUpdate(elId, pos);
        persistUpdate(elId, pos, 0);
      }
    }
  }, [emitElementUpdate, persistUpdate, syncUpdateTask]);

  const buildExportOptions = useCallback(
    () => ({
      title: workspaceTitle,
      elements: elementsRef.current,
      taskCards: taskCardsRef.current,
      members: workspaceMembers,
      bgPattern,
      locale,
    }),
    [bgPattern, locale, workspaceMembers, workspaceTitle],
  );

  const handleExportCanvasPng = useCallback(() => {
    exportCanvasToPng(buildExportOptions());
    setIsExportMenuOpen(false);
  }, [buildExportOptions]);

  const handleExportPdfPrint = useCallback(() => {
    exportWorkspaceToPdfPrint(buildExportOptions());
    setIsExportMenuOpen(false);
  }, [buildExportOptions]);

  const handleExportMarkdown = useCallback(() => {
    exportWorkspaceToMarkdown(buildExportOptions());
    setIsExportMenuOpen(false);
  }, [buildExportOptions]);

  const handleCopyMarkdown = useCallback(async () => {
    const copied = await copyWorkspaceMarkdown(buildExportOptions());
    if (copied) {
      setMarkdownCopied(true);
      window.setTimeout(() => setMarkdownCopied(false), 1800);
    }
  }, [buildExportOptions]);

  // External clipboard import: Ctrl+V plain text -> Sticky Note, or pasted file -> Document upload dialog
  useEffect(() => {
    function handleWindowPaste(event: ClipboardEvent) {
      if (
        isReadOnly ||
        viewMode !== "canvas" ||
        isEditableTarget(event.target) ||
        isEditableTarget(document.activeElement) ||
        isManualTaskOpen ||
        Boolean(pendingUpload)
      ) {
        return;
      }

      const clipboardData = event.clipboardData;
      if (!clipboardData) return;

      const stage = stageRef.current;
      const centerScreenX = stage ? stage.clientWidth / 2 : 520;
      const centerScreenY = stage ? stage.clientHeight / 2 : 340;
      const worldCenter = screenToWorld(
        centerScreenX,
        centerScreenY,
        viewportRef.current,
      );

      // 1. Pasted document file (PDF / TXT / MD)
      const pastedFile = Array.from(clipboardData.files).find((file) => {
        const lowerName = file.name.toLowerCase();
        return (
          file.type === "application/pdf" ||
          file.type.startsWith("text/") ||
          lowerName.endsWith(".pdf") ||
          lowerName.endsWith(".txt") ||
          lowerName.endsWith(".md")
        );
      });
      if (pastedFile) {
        event.preventDefault();
        setPendingUpload({
          file: pastedFile,
          worldX: Math.round(worldCenter.x - 136),
          worldY: Math.round(worldCenter.y - 72),
        });
        return;
      }

      // 2. Pasted external text -> instant Sticky Note on canvas
      const rawText = clipboardData.getData("text/plain").trim();
      if (!rawText) return;

      event.preventDefault();
      const content = rawText.slice(0, 3900);
      const lineCount = content.split("\n").length;
      const width = content.length > 180 || lineCount > 5 ? 300 : DEFAULT_STICKY_WIDTH;
      const estimatedLines = Math.max(lineCount, Math.ceil(content.length / (width > 260 ? 34 : 24)));
      const height = Math.min(
        380,
        Math.max(DEFAULT_STICKY_HEIGHT, 64 + estimatedLines * 22),
      );
      const now = new Date().toISOString();
      const id = createElementId();

      addElement({
        id,
        workspaceId: workspace.id,
        type: "sticky",
        posX: Math.round(worldCenter.x - width / 2),
        posY: Math.round(worldCenter.y - height / 2),
        payload: {
          kind: "sticky",
          content,
          color: stickyColor,
          width,
          height,
        },
        createdAt: now,
        updatedAt: now,
      });
      selectSingle(id);
      setActiveTool("select");
    }

    window.addEventListener("paste", handleWindowPaste);
    return () => {
      window.removeEventListener("paste", handleWindowPaste);
    };
  }, [
    addElement,
    isManualTaskOpen,
    isReadOnly,
    pendingUpload,
    selectSingle,
    stickyColor,
    viewMode,
    workspace.id,
  ]);

  // Keyboard shortcuts (V, H, P, M, C, E, T, S, F, Space pan, Delete, Ctrl+A, Ctrl+D, Arrow nudge, Undo/Redo, Ctrl+/- /0)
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
        if (!isReadOnly && lower === "a") {
          event.preventDefault();
          const allIds = [
            ...elementsRef.current.map((el) => el.id),
            ...taskCardsRef.current.map((card) => card.id),
          ];
          setActiveTool("select");
          setSelectedIds(allIds);
          return;
        }
        if (!isReadOnly && lower === "c" && selectedIdsRef.current.length > 0) {
          event.preventDefault();
          copySelectedItems();
          return;
        }
        if (!isReadOnly && lower === "v" && clipboardRef.current) {
          event.preventDefault();
          void pasteClipboardItems();
          return;
        }
        if (!isReadOnly && lower === "d") {
          event.preventDefault();
          void duplicateSelectedItems();
          return;
        }
        if (!isReadOnly && lower === "z") {
          event.preventDefault();
          if (event.shiftKey) {
            handleRedo();
          } else {
            handleUndo();
          }
          return;
        }
        if (
          event.key === "=" ||
          event.key === "+" ||
          event.code === "NumpadAdd"
        ) {
          event.preventDefault();
          handleZoomStep(1);
          return;
        }
        if (
          event.key === "-" ||
          event.key === "_" ||
          event.code === "NumpadSubtract"
        ) {
          event.preventDefault();
          handleZoomStep(-1);
          return;
        }
        if (event.key === "0" || event.code === "Numpad0") {
          event.preventDefault();
          handleResetZoom100();
          return;
        }
      }

      if (
        !isReadOnly &&
        (event.key === "Delete" || event.key === "Backspace") &&
        selectedIdsRef.current.length > 0
      ) {
        event.preventDefault();
        deleteSelectedItems();
        return;
      }

      if (
        !isReadOnly &&
        (event.key === "ArrowUp" ||
          event.key === "ArrowDown" ||
          event.key === "ArrowLeft" ||
          event.key === "ArrowRight") &&
        selectedIdsRef.current.length > 0
      ) {
        event.preventDefault();
        const step = event.shiftKey ? 20 : 4;
        if (event.key === "ArrowUp") nudgeSelectedItems(0, -step);
        else if (event.key === "ArrowDown") nudgeSelectedItems(0, step);
        else if (event.key === "ArrowLeft") nudgeSelectedItems(-step, 0);
        else if (event.key === "ArrowRight") nudgeSelectedItems(step, 0);
        return;
      }

      if (event.code === "Space" && !event.repeat) {
        event.preventDefault();
        setIsSpaceHeld(true);
        return;
      }

      const key = event.key.toLowerCase();
      if (!isReadOnly && key === "v") setActiveTool("select");
      else if (key === "h") setActiveTool("pan");
      else if (!isReadOnly && key === "p") setActiveTool("draw");
      else if (!isReadOnly && key === "m") setActiveTool("highlighter");
      else if (!isReadOnly && key === "c") setActiveTool("connector");
      else if (!isReadOnly && key === "e") setActiveTool("eraser");
      else if (!isReadOnly && key === "t") setActiveTool("text");
      else if (!isReadOnly && key === "s") setActiveTool("sticky");
      else if (key === "f") handleFitToContent();
      else if (key === "?") setIsShortcutsOpen((prev) => !prev);
      else if (key === "escape") {
        setSelectedIds([]);
        setIsShortcutsOpen(false);
        setIsExportMenuOpen(false);
        setIsShareModalOpen(false);
        setIsTemplatesOpen(false);
        setIsMembersOpen(false);
        setContextMenu(null);
      }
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
    copySelectedItems,
    deleteSelectedItems,
    duplicateSelectedItems,
    handleFitToContent,
    handleRedo,
    handleResetZoom100,
    handleUndo,
    handleZoomStep,
    isReadOnly,
    nudgeSelectedItems,
    pasteClipboardItems,
  ]);

  const eraseStrokeAtWorld = useCallback(
    (worldX: number, worldY: number) => {
      const tolerance = 12 / viewport.zoom;
      const hitStroke = strokes.find((stroke) =>
        hitTestStroke(worldX, worldY, stroke.payload, tolerance),
      );
      if (hitStroke) {
        removeElementById(hitStroke.id);
        return;
      }

      if (eraserMode === "strokes") return;

      const hitConnector = connectors.find((connector) => {
        const resolved = resolveConnectorEndpoints(
          connector.payload,
          elementsRef.current,
          taskCardBoundsList,
        );
        return resolved
          ? hitTestConnectorEndpoints(
              worldX,
              worldY,
              resolved,
              tolerance,
              connector.payload.curve,
            )
          : false;
      });
      if (hitConnector) {
        removeElementById(hitConnector.id);
      }
    },
    [
      connectors,
      eraserMode,
      removeElementById,
      strokes,
      taskCardBoundsList,
      viewport.zoom,
    ],
  );

  // Track touch pointers in capture phase so 2-finger pinch works even when a finger lands on a card
  const handleStagePointerDownCapture = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (
        event.button === 0 &&
        !(
          event.target instanceof Element &&
          event.target.closest('[role="menu"]')
        )
      ) {
        setContextMenu(null);
      }
      if (event.pointerType !== "touch") return;
      const stage = stageRef.current;
      if (!stage) return;

      const rect = stage.getBoundingClientRect();
      const localX = event.clientX - rect.left;
      const localY = event.clientY - rect.top;
      activePointersRef.current.set(event.pointerId, { x: localX, y: localY });

      if (activePointersRef.current.size === 2) {
        event.stopPropagation();
        activeStrokeRef.current = null;
        activeConnectorRef.current = null;
        dragConnectorEndpointRef.current = null;
        dragNodeRef.current = null;
        marqueeRef.current = null;
        setMarqueeBox(null);
        panStateRef.current = null;
        setIsPanningVisual(false);
        isErasingRef.current = false;

        for (const pointerId of activePointersRef.current.keys()) {
          try {
            stage.setPointerCapture(pointerId);
          } catch {
            // Pointer may not be capturable on all browsers
          }
        }

        const pts = Array.from(activePointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        const currentVp = viewportRef.current;
        const worldMid = screenToWorld(midX, midY, currentVp);

        pinchStateRef.current = {
          initialDistance: Math.max(dist, 1),
          initialZoom: currentVp.zoom,
          worldCenterX: worldMid.x,
          worldCenterY: worldMid.y,
        };
      }
    },
    [],
  );

  const handleStagePointerUpCapture = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.pointerType !== "touch") return;
      activePointersRef.current.delete(event.pointerId);
      if (activePointersRef.current.size < 2) {
        pinchStateRef.current = null;
      }
    },
    [],
  );

  const handleStageContextMenu = useCallback(
    (event: ReactMouseEvent<HTMLDivElement>) => {
      if (isReadOnly) return;
      const stage = stageRef.current;
      if (!stage) return;
      event.preventDefault();

      // Capture highlighted text inside textarea/input or document selection (if any)
      let highlightedText = "";
      if (
        event.target instanceof HTMLTextAreaElement ||
        event.target instanceof HTMLInputElement
      ) {
        const start = event.target.selectionStart ?? 0;
        const end = event.target.selectionEnd ?? 0;
        if (end > start) {
          highlightedText = event.target.value.slice(start, end).trim();
        }
      }
      if (!highlightedText && typeof window !== "undefined") {
        highlightedText = window.getSelection()?.toString().trim() ?? "";
      }

      // Auto-select the right-clicked canvas node if it isn't already part of the active selection
      const nodeEl =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>("[data-canvas-node-id]")
          : null;
      const clickedNodeId = nodeEl?.dataset.canvasNodeId ?? null;
      let effectiveSelectedCount = selectedIdsRef.current.length;

      if (clickedNodeId && !selectedIdsRef.current.includes(clickedNodeId)) {
        selectSingle(clickedNodeId);
        effectiveSelectedCount = 1;
      }

      const rect = stage.getBoundingClientRect();
      const localX = event.clientX - rect.left;
      const localY = event.clientY - rect.top;
      const world = screenToWorld(localX, localY, viewportRef.current);

      const menuW = 248;
      const baseH =
        effectiveSelectedCount > 0 || clipboardRef.current ? 410 : 280;
      const menuH = highlightedText ? Math.min(rect.height - 16, baseH + 115) : baseH;
      const clampedX = Math.max(8, Math.min(localX, rect.width - menuW - 8));
      const clampedY = Math.max(8, Math.min(localY, rect.height - menuH - 8));

      setContextMenu({
        x: clampedX,
        y: clampedY,
        worldX: world.x,
        worldY: world.y,
        selectedText: highlightedText.slice(0, 400),
      });
    },
    [isReadOnly, selectSingle],
  );

  const handleStagePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      setContextMenu(null);
      setIsExportMenuOpen(false);
      const stage = stageRef.current;
      if (!stage) return;

      if (pinchStateRef.current || activePointersRef.current.size >= 2) {
        return;
      }

      const rect = stage.getBoundingClientRect();
      const localX = event.clientX - rect.left;
      const localY = event.clientY - rect.top;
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

      if (effectiveTool === "draw" || effectiveTool === "highlighter") {
        setSelectedIds([]);
        stage.setPointerCapture(event.pointerId);
        activeStrokeRef.current = {
          strokeId: createElementId(),
          points: [world.x, world.y],
          color: effectiveTool === "highlighter" ? highlighterColor : inkColor,
          strokeWidth:
            effectiveTool === "highlighter" ? highlighterWidth : strokeWidth,
          opacity: effectiveTool === "highlighter" ? HIGHLIGHTER_OPACITY : 1,
        };
        renderStrokesCanvas();
        return;
      }

      if (effectiveTool === "connector") {
        setSelectedIds([]);
        stage.setPointerCapture(event.pointerId);
        const startNode = findConnectableNodeAtPoint(
          world.x,
          world.y,
          elementsRef.current,
          taskCardBoundsList,
        );
        activeConnectorRef.current = {
          fromElementId: startNode?.id,
          x1: world.x,
          y1: world.y,
          x2: world.x,
          y2: world.y,
          color: inkColor,
          curve: connectorCurve,
          lineStyle: connectorLineStyle,
          arrowHeads: connectorArrowHeads,
        };
        setSnapTargetNodeId(startNode?.id ?? null);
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
        const height = stickyVariant === "pill" ? 96 : DEFAULT_STICKY_HEIGHT;
        const element: CanvasElementItem = {
          id,
          workspaceId: workspace.id,
          type: "sticky",
          posX: world.x - DEFAULT_STICKY_WIDTH / 2,
          posY: world.y - height / 2,
          payload: {
            kind: "sticky",
            content: "",
            color: stickyColor,
            ...(stickyVariant !== "classic" ? { variant: stickyVariant } : {}),
            width: DEFAULT_STICKY_WIDTH,
            height,
          },
          createdAt: now,
          updatedAt: now,
        };
        addElement(element);
        selectSingle(id);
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
        selectSingle(id);
        setNewlyCreatedId(id);
        setActiveTool("select");
        return;
      }

      // Select tool on canvas: first check if user clicked a stroke or connector
      const hitTolerance = 12 / viewport.zoom;
      const hitConnector = connectors.find((c) => {
        const resolved = resolveConnectorEndpoints(
          c.payload,
          elementsRef.current,
          taskCardBoundsList,
        );
        return resolved
          ? hitTestConnectorEndpoints(
              world.x,
              world.y,
              resolved,
              hitTolerance,
              c.payload.curve,
            )
          : false;
      });
      if (hitConnector) {
        if (event.shiftKey) {
          toggleSelectId(hitConnector.id);
        } else {
          selectSingle(hitConnector.id);
        }
        return;
      }

      const hitStroke = strokes.find((s) =>
        hitTestStroke(world.x, world.y, s.payload, hitTolerance),
      );
      if (hitStroke) {
        if (event.shiftKey) {
          toggleSelectId(hitStroke.id);
        } else {
          selectSingle(hitStroke.id);
        }
        return;
      }

      // Select tool on empty canvas -> start marquee multi-select box
      if (!event.shiftKey) {
        setSelectedIds([]);
      }
      stage.setPointerCapture(event.pointerId);
      const box: MarqueeScreenBox = {
        startX: localX,
        startY: localY,
        currentX: localX,
        currentY: localY,
      };
      marqueeRef.current = box;
      setMarqueeBox(box);
    },
    [
      addElement,
      connectorArrowHeads,
      connectorCurve,
      connectorLineStyle,
      connectors,
      effectiveTool,
      eraseStrokeAtWorld,
      highlighterColor,
      highlighterWidth,
      inkColor,
      renderStrokesCanvas,
      selectSingle,
      stickyColor,
      stickyVariant,
      strokeWidth,
      strokes,
      taskCardBoundsList,
      textSize,
      toggleSelectId,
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

      // Broadcast live cursor position in world coordinates (throttled inside hook)
      const cursorWorld = screenToWorld(localX, localY, viewport);
      emitCursorMove(cursorWorld.x, cursorWorld.y);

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

      // Dragging an endpoint of an existing connector (with live auto-snap + live broadcast)
      if (dragConnectorEndpointRef.current) {
        const dragConn = dragConnectorEndpointRef.current;
        const world = screenToWorld(localX, localY, viewport);
        const hovered = findConnectableNodeAtPoint(
          world.x,
          world.y,
          elementsRef.current,
          taskCardBoundsList,
        );

        const targetConn = elementsRef.current.find(
          (item) =>
            item.id === dragConn.connectorId &&
            item.payload.kind === "connector",
        );
        if (targetConn && targetConn.payload.kind === "connector") {
          const otherNodeId =
            dragConn.endpoint === "start"
              ? targetConn.payload.toElementId
              : targetConn.payload.fromElementId;
          const snappedId =
            hovered && hovered.id !== otherNodeId ? hovered.id : undefined;

          setSnapTargetNodeId(snappedId ?? null);

          const nextPayload: ConnectorPayload =
            dragConn.endpoint === "start"
              ? {
                  ...targetConn.payload,
                  fromElementId: snappedId,
                  x1: world.x,
                  y1: world.y,
                }
              : {
                  ...targetConn.payload,
                  toElementId: snappedId,
                  x2: world.x,
                  y2: world.y,
                };

          setElements((prev) =>
            prev.map((item) =>
              item.id === dragConn.connectorId
                ? { ...item, payload: nextPayload }
                : item,
            ),
          );

          const now = performance.now();
          if (now - lastDragEmitAtRef.current >= 33) {
            lastDragEmitAtRef.current = now;
            emitElementUpdate(dragConn.connectorId, { payload: nextPayload });
          }
        }
        return;
      }

      // Dragging one or multiple selected nodes together (with ~30fps live broadcast)
      if (dragNodeRef.current) {
        const drag = dragNodeRef.current;
        const dx = (event.clientX - drag.startClientX) / viewport.zoom;
        const dy = (event.clientY - drag.startClientY) / viewport.zoom;

        const movedElementPositions = new Map<
          string,
          { posX: number; posY: number }
        >();

        const nextItems: DragNodeItem[] = drag.items.map((item) => {
          const nextPosX = item.originPosX + dx;
          const nextPosY = item.originPosY + dy;

          if (item.kind === "task") {
            updateTaskLocalPosition(item.id, nextPosX, nextPosY);
          } else {
            movedElementPositions.set(item.id, {
              posX: nextPosX,
              posY: nextPosY,
            });
          }

          return {
            ...item,
            latestPosX: nextPosX,
            latestPosY: nextPosY,
          };
        });

        dragNodeRef.current = {
          ...drag,
          items: nextItems,
        };

        if (movedElementPositions.size > 0) {
          setElements((prev) =>
            prev.map((item) => {
              const next = movedElementPositions.get(item.id);
              return next
                ? { ...item, posX: next.posX, posY: next.posY }
                : item;
            }),
          );
        }

        const now = performance.now();
        if (now - lastDragEmitAtRef.current >= 33) {
          lastDragEmitAtRef.current = now;
          for (const item of nextItems) {
            if (item.kind === "task") {
              emitTaskUpdate(item.id, {
                posX: item.latestPosX,
                posY: item.latestPosY,
              });
            } else {
              emitElementUpdate(item.id, {
                posX: item.latestPosX,
                posY: item.latestPosY,
              });
            }
          }
        }
        return;
      }

      // Marquee multi-select box
      if (marqueeRef.current) {
        const nextBox: MarqueeScreenBox = {
          ...marqueeRef.current,
          currentX: localX,
          currentY: localY,
        };
        marqueeRef.current = nextBox;
        setMarqueeBox(nextBox);

        const p1 = screenToWorld(
          Math.min(nextBox.startX, nextBox.currentX),
          Math.min(nextBox.startY, nextBox.currentY),
          viewport,
        );
        const p2 = screenToWorld(
          Math.max(nextBox.startX, nextBox.currentX),
          Math.max(nextBox.startY, nextBox.currentY),
          viewport,
        );
        const marqueeBounds = {
          minX: p1.x,
          minY: p1.y,
          maxX: p2.x,
          maxY: p2.y,
        };

        const hits: string[] = [];
        for (const el of elementsRef.current) {
          const bounds = getElementBounds(
            el,
            elementsRef.current,
            taskCardBoundsList,
          );
          if (bounds && rectsIntersect(marqueeBounds, bounds)) {
            hits.push(el.id);
          }
        }
        for (const card of taskCardsRef.current) {
          const bounds = getTaskCardBounds({
            posX: card.posX,
            posY: card.posY,
            subtasksCount: card.subtasks.length,
          });
          if (rectsIntersect(marqueeBounds, bounds)) {
            hits.push(card.id);
          }
        }
        setSelectedIds(hits);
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

      // Connector arrow drawing with live node auto-snap
      if (activeConnectorRef.current) {
        const world = screenToWorld(localX, localY, viewport);
        const hovered = findConnectableNodeAtPoint(
          world.x,
          world.y,
          elementsRef.current,
          taskCardBoundsList,
        );
        const snappedTargetId =
          hovered && hovered.id !== activeConnectorRef.current.fromElementId
            ? hovered.id
            : undefined;
        activeConnectorRef.current.toElementId = snappedTargetId;
        activeConnectorRef.current.x2 = world.x;
        activeConnectorRef.current.y2 = world.y;
        setSnapTargetNodeId(snappedTargetId ?? null);
        renderStrokesCanvas();
        return;
      }

      // Freehand drawing (with ~30fps live stroke preview broadcast)
      if (activeStrokeRef.current) {
        const activeStroke = activeStrokeRef.current;
        const world = screenToWorld(localX, localY, viewport);
        const pts = activeStroke.points;
        const prevX = pts[pts.length - 2];
        const prevY = pts[pts.length - 1];

        if (Math.hypot(world.x - prevX, world.y - prevY) >= 2 / viewport.zoom) {
          pts.push(world.x, world.y);
          renderStrokesCanvas();
          emitStrokeLive({
            strokeId: activeStroke.strokeId,
            points: pts.slice(0, 4000),
            color: activeStroke.color,
            strokeWidth: activeStroke.strokeWidth,
            ...(activeStroke.opacity < 1
              ? { opacity: activeStroke.opacity }
              : {}),
          });
        }
        return;
      }

      // Erasing strokes & connectors while dragging
      if (isErasingRef.current) {
        const world = screenToWorld(localX, localY, viewport);
        eraseStrokeAtWorld(world.x, world.y);
      }
    },
    [
      emitCursorMove,
      emitElementUpdate,
      emitStrokeLive,
      emitTaskUpdate,
      eraseStrokeAtWorld,
      renderStrokesCanvas,
      taskCardBoundsList,
      updateTaskLocalPosition,
      viewport,
    ],
  );

  const handleStagePointerUp = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      activePointersRef.current.delete(event.pointerId);
      if (activePointersRef.current.size < 2) {
        pinchStateRef.current = null;
      }

      if (dragConnectorEndpointRef.current) {
        const dragConn = dragConnectorEndpointRef.current;
        dragConnectorEndpointRef.current = null;
        setSnapTargetNodeId(null);

        const updated = elementsRef.current.find(
          (item) => item.id === dragConn.connectorId,
        );
        if (updated && updated.payload.kind === "connector") {
          const resolved = resolveConnectorEndpoints(
            updated.payload,
            elementsRef.current,
            taskCardBoundsList,
          );
          const finalPayload: ConnectorPayload = resolved
            ? {
                ...updated.payload,
                x1: resolved.x1,
                y1: resolved.y1,
                x2: resolved.x2,
                y2: resolved.y2,
              }
            : updated.payload;
          updateElementPayload(updated.id, finalPayload, 0);
        }
      }

      if (marqueeRef.current) {
        marqueeRef.current = null;
        setMarqueeBox(null);
      }

      if (dragNodeRef.current) {
        const drag = dragNodeRef.current;
        dragNodeRef.current = null;

        for (const item of drag.items) {
          const moved =
            Math.abs(item.latestPosX - item.originPosX) > 0.5 ||
            Math.abs(item.latestPosY - item.originPosY) > 0.5;

          if (!moved) continue;

          if (item.kind === "task") {
            void syncUpdateTask(item.id, {
              posX: item.latestPosX,
              posY: item.latestPosY,
            });
          } else {
            pushHistory({
              type: "move",
              elementId: item.id,
              from: { posX: item.originPosX, posY: item.originPosY },
              to: { posX: item.latestPosX, posY: item.latestPosY },
            });
            emitElementUpdate(item.id, {
              posX: item.latestPosX,
              posY: item.latestPosY,
            });
            persistUpdate(
              item.id,
              { posX: item.latestPosX, posY: item.latestPosY },
              0,
            );
          }
        }
      }

      if (panStateRef.current) {
        panStateRef.current = null;
        setIsPanningVisual(false);
      }

      if (activeConnectorRef.current) {
        const finished = activeConnectorRef.current;
        activeConnectorRef.current = null;
        setSnapTargetNodeId(null);

        const resolved = resolveConnectorEndpoints(
          {
            kind: "connector",
            fromElementId: finished.fromElementId,
            toElementId: finished.toElementId,
            x1: finished.x1,
            y1: finished.y1,
            x2: finished.x2,
            y2: finished.y2,
            color: finished.color,
          },
          elementsRef.current,
          taskCardBoundsList,
        );

        const x1 = resolved?.x1 ?? finished.x1;
        const y1 = resolved?.y1 ?? finished.y1;
        const x2 = resolved?.x2 ?? finished.x2;
        const y2 = resolved?.y2 ?? finished.y2;

        const length = Math.hypot(x2 - x1, y2 - y1);
        const isNodeToNode =
          Boolean(finished.fromElementId) &&
          Boolean(finished.toElementId) &&
          finished.fromElementId !== finished.toElementId;

        if (length >= 8 || isNodeToNode) {
          const now = new Date().toISOString();
          const newId = createElementId();
          const connectorElement: CanvasElementItem = {
            id: newId,
            workspaceId: workspace.id,
            type: "connector",
            posX: x1,
            posY: y1,
            payload: {
              kind: "connector",
              ...(finished.fromElementId
                ? { fromElementId: finished.fromElementId }
                : {}),
              ...(finished.toElementId
                ? { toElementId: finished.toElementId }
                : {}),
              x1,
              y1,
              x2,
              y2,
              color: finished.color,
              ...(finished.curve !== "straight"
                ? { curve: finished.curve }
                : {}),
              ...(finished.lineStyle !== "solid"
                ? { lineStyle: finished.lineStyle }
                : {}),
              ...(finished.arrowHeads !== "end"
                ? { arrowHeads: finished.arrowHeads }
                : {}),
            },
            createdAt: now,
            updatedAt: now,
          };
          addElement(connectorElement);
          selectSingle(newId);
        } else {
          renderStrokesCanvas();
        }
      }

      if (activeStrokeRef.current) {
        const finished = activeStrokeRef.current;
        activeStrokeRef.current = null;
        emitStrokeLiveEnd(finished.strokeId);

        if (finished.points.length >= 2) {
          const now = new Date().toISOString();
          const strokeElement: CanvasElementItem = {
            id: finished.strokeId,
            workspaceId: workspace.id,
            type: "stroke",
            posX: finished.points[0],
            posY: finished.points[1],
            payload: {
              kind: "stroke",
              points: finished.points,
              color: finished.color,
              strokeWidth: finished.strokeWidth,
              ...(finished.opacity < 1 ? { opacity: finished.opacity } : {}),
            },
            createdAt: now,
            updatedAt: now,
          };
          addElement(strokeElement);
        }
      }

      isErasingRef.current = false;
    },
    [
      addElement,
      emitElementUpdate,
      emitStrokeLiveEnd,
      persistUpdate,
      pushHistory,
      renderStrokesCanvas,
      selectSingle,
      syncUpdateTask,
      taskCardBoundsList,
      updateElementPayload,
      workspace.id,
    ],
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

      const currentSelected = selectedIdsRef.current;
      const isMultiDrag =
        currentSelected.length > 1 && currentSelected.includes(node.id);

      const items: DragNodeItem[] = [];

      if (isMultiDrag) {
        const selectedSet = new Set(currentSelected);
        for (const el of elementsRef.current) {
          if (
            selectedSet.has(el.id) &&
            (el.payload.kind === "sticky" ||
              el.payload.kind === "text" ||
              el.payload.kind === "document")
          ) {
            items.push({
              kind: "element",
              id: el.id,
              originPosX: el.posX,
              originPosY: el.posY,
              latestPosX: el.posX,
              latestPosY: el.posY,
            });
          }
        }
        for (const card of taskCardsRef.current) {
          if (selectedSet.has(card.id)) {
            items.push({
              kind: "task",
              id: card.id,
              originPosX: card.posX,
              originPosY: card.posY,
              latestPosX: card.posX,
              latestPosY: card.posY,
            });
          }
        }
      } else {
        items.push({
          kind,
          id: node.id,
          originPosX: node.posX,
          originPosY: node.posY,
          latestPosX: node.posX,
          latestPosY: node.posY,
        });
      }

      dragNodeRef.current = {
        startClientX: event.clientX,
        startClientY: event.clientY,
        items,
      };
    },
    [],
  );

  const stageCursorClass = useMemo(() => {
    if (isPanningVisual) return "cursor-grabbing";
    if (effectiveTool === "pan") return "cursor-grab";
    if (
      effectiveTool === "draw" ||
      effectiveTool === "highlighter" ||
      effectiveTool === "connector" ||
      effectiveTool === "eraser"
    ) {
      return "cursor-crosshair";
    }
    if (effectiveTool === "text") return "cursor-text";
    if (effectiveTool === "sticky") return "cursor-copy";
    return "cursor-default";
  }, [effectiveTool, isPanningVisual]);

  const canvasBackgroundStyle = useMemo(
    () => buildCanvasBackgroundStyle(bgPattern, viewport),
    [bgPattern, viewport],
  );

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
      if (isReadOnly) return;
      if (!Array.from(event.dataTransfer.types).includes("Files")) return;
      event.preventDefault();
      setIsFileDragOver(true);
    },
    [isReadOnly],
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
      if (isReadOnly) return;

      const file = event.dataTransfer.files[0];
      const stage = stageRef.current;
      if (!file || !stage) return;

      const rect = stage.getBoundingClientRect();
      openUploadDialog(file, event.clientX - rect.left, event.clientY - rect.top);
    },
    [isReadOnly, openUploadDialog],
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
      if (document.chunkCount > 0) {
        setAgentDocumentId(document.id);
      }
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

  const selectedNotesText = useMemo(() => {
    const snippets: string[] = [];
    for (const el of elements) {
      if (!selectedIdSet.has(el.id)) continue;
      if (el.payload.kind === "sticky" || el.payload.kind === "text") {
        const text = el.payload.content.trim();
        if (text) snippets.push(text);
      }
    }
    return snippets.join("\n\n");
  }, [elements, selectedIdSet]);

  const handleInsertTemplate = useCallback(
    (templateId: CanvasTemplateId) => {
      const origin = getNextSideBySideOrigin(
        elementsRef.current,
        taskCardsRef.current.map((card) => ({
          id: card.id,
          posX: card.posX,
          posY: card.posY,
          subtasksCount: card.subtasks.length,
        })),
      );

      const blueprints = buildCanvasTemplateElements(
        templateId,
        origin.x,
        origin.y,
        locale,
      );
      if (blueprints.length === 0) return;

      const now = new Date().toISOString();
      const insertedIds: string[] = [];
      const createdElements: CanvasElementItem[] = [];

      for (const blueprint of blueprints) {
        const id = blueprint.id ?? createElementId();
        const element: CanvasElementItem = {
          id,
          workspaceId: workspace.id,
          type: blueprint.type,
          posX: blueprint.posX,
          posY: blueprint.posY,
          payload: blueprint.payload,
          createdAt: now,
          updatedAt: now,
        };
        insertedIds.push(id);
        createdElements.push(element);
        addElement(element);
      }

      setSelectedIds(insertedIds);
      setActiveTool("select");
      setIsTemplatesOpen(false);
      focusOnCanvasIds(insertedIds, createdElements);
    },
    [addElement, focusOnCanvasIds, locale, workspace.id],
  );

  const handleApplyBoardTemplate = useCallback(
    async (templateId: BoardTemplateId) => {
      const template = getBoardTemplateById(templateId, locale);
      if (!template) return;

      const origin = getNextSideBySideOrigin(
        elementsRef.current,
        taskCardsRef.current.map((card) => ({
          id: card.id,
          posX: card.posX,
          posY: card.posY,
          subtasksCount: card.subtasks.length,
        })),
      );

      for (let idx = 0; idx < template.cards.length; idx += 1) {
        const cardBlueprint = template.cards[idx];
        const created = await createManualTask({
          title: cardBlueprint.title,
          courseTag: cardBlueprint.courseTag,
          status: cardBlueprint.status,
          subtasks: cardBlueprint.subtasks.map((text) => ({
            id: crypto.randomUUID(),
            text,
            done: false,
          })),
          posX: origin.x + idx * 344,
          posY: origin.y,
        });
        if (created) {
          emitTaskCreate(created);
        }
      }
    },
    [createManualTask, emitTaskCreate, locale],
  );

  const selectedConnectorInfo = useMemo(() => {
    if (selectedIds.length !== 1 || effectiveTool !== "select") return null;
    const found = connectors.find((item) => item.id === selectedIds[0]);
    if (!found) return null;
    const endpoints = resolveConnectorEndpoints(
      found.payload,
      elements,
      taskCardBoundsList,
    );
    if (!endpoints) return null;
    return { element: found, endpoints };
  }, [connectors, effectiveTool, elements, selectedIds, taskCardBoundsList]);

  const snapTargetBounds = useMemo(() => {
    if (!snapTargetNodeId) return null;
    return findConnectableNodeBoundsById(
      snapTargetNodeId,
      elements,
      taskCardBoundsList,
    );
  }, [elements, snapTargetNodeId, taskCardBoundsList]);

  const handleGenerateTaskFromSelection = useCallback(async () => {
    if (!selectedNotesText || isTaskGenerating) return;
    const pos = getNextTaskPosition();
    const created = await generateAiTask({
      text: selectedNotesText,
      sourceType: "manual",
      ...pos,
    });
    if (created) {
      emitTaskCreate(created);
      selectSingle(created.id);
      setActiveTool("select");
    } else {
      setIsKarsaAiOpen(true);
    }
  }, [
    emitTaskCreate,
    generateAiTask,
    getNextTaskPosition,
    isTaskGenerating,
    selectSingle,
    selectedNotesText,
  ]);

  const handleGenerateTaskFromDoc = useCallback(
    async (documentId: string, posX: number, posY: number) => {
      const created = await generateAiTask({
        documentId,
        sourceType: "drop",
        posX,
        posY,
      });
      if (created) {
        emitTaskCreate(created);
        selectSingle(created.id);
        setActiveTool("select");
      } else {
        setIsKarsaAiOpen(true);
      }
    },
    [emitTaskCreate, generateAiTask, selectSingle],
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
                  aria-label={t("Canvas title", "Judul kanvas")}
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
                title={t("Click to rename canvas", "Klik untuk ubah nama kanvas")}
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
            <div className="flex items-center gap-2 text-[11px] text-zinc-400">
              <span
                className={`inline-flex shrink-0 items-center gap-1 ${
                  combinedSaveStatus === "error"
                    ? "text-red-600"
                    : "text-zinc-400"
                }`}
              >
                {combinedSaveStatus === "saving" && (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" />
                    <span>{t("Saving...", "Menyimpan...")}</span>
                  </>
                )}
                {combinedSaveStatus === "saved" && (
                  <>
                    <Check className="h-3 w-3" />
                    <span>{t("Saved", "Tersimpan")}</span>
                  </>
                )}
                {combinedSaveStatus === "error" && (
                  <>
                    <AlertCircle className="h-3 w-3" />
                    <span>{t("Save failed", "Gagal simpan")}</span>
                  </>
                )}
              </span>
              {isReadOnly && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded bg-amber-50 px-1.5 py-0.25 font-medium text-amber-700">
                    <Eye className="h-3 w-3" />
                    <span>{t("View only", "Hanya Lihat")}</span>
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="relative flex shrink-0 items-center gap-2">
          {/* Segmented View Switcher: Canvas | Board */}
          <div
            role="tablist"
            aria-label={t("Workspace view mode", "Mode tampilan ruang kerja")}
            className="flex items-center rounded-lg border border-zinc-200 bg-zinc-50 p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "canvas"}
              onClick={() => setViewMode("canvas")}
              className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors sm:px-2.5 ${
                viewMode === "canvas"
                  ? "bg-white text-zinc-900 shadow-2xs"
                  : "text-zinc-500 hover:text-zinc-800"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t("Canvas", "Kanvas")}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "board"}
              onClick={() => {
                setIsTemplatesOpen(false);
                setViewMode("board");
              }}
              className={`inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors sm:px-2.5 ${
                viewMode === "board"
                  ? "bg-white text-zinc-900 shadow-2xs"
                  : "text-zinc-500 hover:text-zinc-800"
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Board</span>
              {taskCards.length > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.25 text-[10px] font-semibold tabular-nums ${
                    viewMode === "board"
                      ? "bg-indigo-50 text-indigo-700"
                      : "bg-zinc-200/80 text-zinc-600"
                  }`}
                >
                  {taskCards.length}
                </span>
              )}
            </button>
          </div>

          <LanguageSwitcher compact className="hidden md:inline-flex" />

          {/* Overlapping Member Avatar Stack (hidden on small mobile; accessible inside Share modal) */}
          <button
            type="button"
            onClick={() => setIsMembersOpen((prev) => !prev)}
            title={t(
              `${workspaceMembers.length} ${workspaceMembers.length === 1 ? "member" : "members"} joined`,
              `${workspaceMembers.length} anggota bergabung`,
            )}
            aria-label={t("View canvas members", "Lihat daftar anggota kanvas")}
            aria-expanded={isMembersOpen}
            className={`hidden h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2 text-xs font-medium tabular-nums transition-colors sm:inline-flex ${
              isMembersOpen
                ? "border-indigo-300 bg-indigo-50 text-indigo-700"
                : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50"
            }`}
          >
            <span className="flex items-center -space-x-1.5">
              {workspaceMembers.slice(0, 3).map((member) => {
                const isOnline = onlineUserIdSet.has(member.userId);
                return (
                  <span key={member.userId} className="relative inline-flex">
                    {member.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={member.avatarUrl}
                        alt={member.name}
                        referrerPolicy="no-referrer"
                        className="h-5 w-5 rounded-full object-cover ring-2 ring-white"
                      />
                    ) : (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-zinc-900 text-[9px] font-semibold text-white ring-2 ring-white">
                        {getUserInitials(member.name)}
                      </span>
                    )}
                    {isOnline && (
                      <span
                        title={t("Online now", "Online sekarang")}
                        className="absolute -right-0.5 -bottom-0.5 h-2 w-2 rounded-full bg-emerald-500 ring-1 ring-white"
                      />
                    )}
                  </span>
                );
              })}
            </span>
            {workspaceMembers.length > 3 ? (
              <span className="text-[11px] font-semibold text-zinc-600">
                +{workspaceMembers.length - 3}
              </span>
            ) : (
              <span className="hidden text-[11px] text-zinc-500 md:inline">
                {workspaceMembers.length}
              </span>
            )}
          </button>

          {isMembersOpen && (
            <div className="animate-modal-in absolute top-11 right-0 z-40 w-64 rounded-xl border border-zinc-200 bg-white p-3 shadow-md">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-zinc-900">
                  {t("Canvas Members", "Anggota Kanvas")} ({workspaceMembers.length})
                </span>
                <button
                  type="button"
                  onClick={() => setIsMembersOpen(false)}
                  aria-label={t("Close member list", "Tutup daftar anggota")}
                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <ul className="max-h-56 space-y-1.5 overflow-y-auto">
                {workspaceMembers.map((member) => (
                  <li
                    key={member.userId}
                    className="flex items-center justify-between gap-2 rounded-lg px-1.5 py-1"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {member.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={member.avatarUrl}
                          alt={member.name}
                          referrerPolicy="no-referrer"
                          className="h-6 w-6 shrink-0 rounded-full object-cover ring-1 ring-zinc-200"
                        />
                      ) : (
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-[10px] font-medium text-white">
                          {getUserInitials(member.name)}
                        </span>
                      )}
                      <span className="truncate text-xs font-medium text-zinc-800">
                        {member.name}
                      </span>
                    </div>
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                        member.accessRole === "viewer"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-zinc-100 text-zinc-500"
                      }`}
                    >
                      {member.accessRole === "creator"
                        ? t("Owner", "Pemilik")
                        : member.accessRole === "viewer"
                          ? t("View only", "Hanya Lihat")
                          : "Editor"}
                    </span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => {
                  setIsMembersOpen(false);
                  setIsShareModalOpen(true);
                }}
                className="mt-2.5 flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
              >
                <Share2 className="h-3.5 w-3.5 text-indigo-600" />
                <span>
                  {isCreator
                    ? t("Manage access & invite...", "Kelola akses & undang...")
                    : t("View access & link...", "Lihat akses & link...")}
                </span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setIsMembersOpen(false);
              setIsShareModalOpen(true);
            }}
            aria-label={t("Share canvas", "Bagikan kanvas")}
            title={
              workspaceMeta.linkShareEnabled
                ? t(
                    "Share canvas & manage member access",
                    "Bagikan kanvas & kelola akses anggota",
                  )
                : t(
                    "Link access restricted — manage members",
                    "Akses link dibatasi — kelola anggota",
                  )
            }
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-indigo-600 text-xs font-medium text-white transition-colors hover:bg-indigo-700 sm:h-8 sm:w-auto sm:px-3"
          >
            {workspaceMeta.linkShareEnabled ? (
              <Share2 className="h-3.5 w-3.5" />
            ) : (
              <Lock className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">{t("Share", "Bagikan")}</span>
          </button>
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
          onContextMenu={handleStageContextMenu}
          onPointerDownCapture={handleStagePointerDownCapture}
          onPointerUpCapture={handleStagePointerUpCapture}
          onPointerCancelCapture={handleStagePointerUpCapture}
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerLeave={emitCursorLeave}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerUp}
          className={`absolute inset-0 overflow-hidden touch-none ${stageCursorClass}`}
          style={canvasBackgroundStyle}
        >
          {/* Connector Canvas Layer (behind cards so arrows never bleed over overlapping Task Cards) */}
          <canvas
            ref={connectorCanvasRef}
            className="pointer-events-none absolute inset-0 h-full w-full"
          />

          {/* World-Transformed Layer for Sticky Notes, Text, Documents, & Task Cards */}
          <div
            style={{
              transform: `translate3d(${viewport.x}px, ${viewport.y}px, 0) scale(${viewport.zoom})`,
              transformOrigin: "0 0",
            }}
            className="pointer-events-none absolute top-0 left-0 h-0 w-0"
          >
            {elements.map((element) => {
              const isEraserAll =
                effectiveTool === "eraser" && eraserMode === "all";
              const nodePointerClass =
                effectiveTool === "select" || isEraserAll
                  ? "pointer-events-auto"
                  : "pointer-events-none";

              if (element.payload.kind === "sticky") {
                return (
                  <div key={element.id} className={nodePointerClass}>
                    <StickyNoteNode
                      element={element}
                      payload={element.payload}
                      zoom={viewport.zoom}
                      isSelected={selectedIdSet.has(element.id)}
                      showActionBar={selectedIds.length === 1}
                      isInteractive={effectiveTool === "select"}
                      isEraser={isEraserAll}
                      autoFocus={newlyCreatedId === element.id}
                      onSelect={() => {
                        if (!selectedIdSet.has(element.id)) {
                          selectSingle(element.id);
                        }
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
                  <div key={element.id} className={nodePointerClass}>
                    <TextElementNode
                      element={element}
                      payload={element.payload}
                      isSelected={selectedIdSet.has(element.id)}
                      showActionBar={selectedIds.length === 1}
                      isInteractive={effectiveTool === "select"}
                      isEraser={isEraserAll}
                      autoFocus={newlyCreatedId === element.id}
                      onSelect={() => {
                        if (!selectedIdSet.has(element.id)) {
                          selectSingle(element.id);
                        }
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
                  <div key={element.id} className={nodePointerClass}>
                    <DocumentNode
                      element={element}
                      payload={docPayload}
                      workspaceId={workspace.id}
                      isSelected={selectedIdSet.has(element.id)}
                      isInteractive={effectiveTool === "select"}
                      isGeneratingTask={
                        generatingDocId === docPayload.documentId
                      }
                      onSelect={() => {
                        if (!selectedIdSet.has(element.id)) {
                          selectSingle(element.id);
                        }
                      }}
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
              <div
                key={taskCard.id}
                className={
                  effectiveTool === "select"
                    ? "pointer-events-auto"
                    : "pointer-events-none"
                }
              >
                <TaskCardNode
                  taskCard={taskCard}
                  members={workspaceMembers}
                  isSelected={selectedIdSet.has(taskCard.id)}
                  isInteractive={effectiveTool === "select"}
                  onSelect={() => {
                    if (!selectedIdSet.has(taskCard.id)) {
                      selectSingle(taskCard.id);
                    }
                  }}
                  onStartDrag={(event) => startNodeDrag("task", taskCard, event)}
                  onUpdate={(patch) => void syncUpdateTask(taskCard.id, patch)}
                  onDelete={() => {
                    setSelectedIds((prev) =>
                      prev.filter((id) => id !== taskCard.id),
                    );
                    void syncDeleteTask(taskCard.id);
                  }}
                />
              </div>
            ))}

            {/* Visual Snap Ring when connecting an arrow to a card */}
            {snapTargetBounds && (
              <div
                className="pointer-events-none absolute rounded-xl border-2 border-indigo-500 bg-indigo-500/8"
                style={{
                  left: snapTargetBounds.minX - 4,
                  top: snapTargetBounds.minY - 4,
                  width: snapTargetBounds.maxX - snapTargetBounds.minX + 8,
                  height: snapTargetBounds.maxY - snapTargetBounds.minY + 8,
                }}
              />
            )}

            {/* Draggable Start/End Handles for Selected Connector */}
            {selectedConnectorInfo && (
              <>
                <button
                  type="button"
                  aria-label={t("Move arrow start", "Geser pangkal panah")}
                  title={t(
                    "Drag to move or snap arrow start",
                    "Seret untuk memindah atau menempelkan pangkal panah",
                  )}
                  onPointerDown={(event) => {
                    event.stopPropagation();
                    stageRef.current?.setPointerCapture(event.pointerId);
                    dragConnectorEndpointRef.current = {
                      connectorId: selectedConnectorInfo.element.id,
                      endpoint: "start",
                    };
                  }}
                  style={{
                    left: selectedConnectorInfo.endpoints.x1 - 7,
                    top: selectedConnectorInfo.endpoints.y1 - 7,
                  }}
                  className="pointer-events-auto absolute z-20 h-3.5 w-3.5 cursor-grab rounded-full border-2 border-indigo-600 bg-white shadow-xs transition-transform hover:scale-125 active:cursor-grabbing"
                />
                <button
                  type="button"
                  aria-label={t("Move arrow end", "Geser ujung panah")}
                  title={t(
                    "Drag to move or snap arrow end",
                    "Seret untuk memindah atau menempelkan ujung panah",
                  )}
                  onPointerDown={(event) => {
                    event.stopPropagation();
                    stageRef.current?.setPointerCapture(event.pointerId);
                    dragConnectorEndpointRef.current = {
                      connectorId: selectedConnectorInfo.element.id,
                      endpoint: "end",
                    };
                  }}
                  style={{
                    left: selectedConnectorInfo.endpoints.x2 - 7,
                    top: selectedConnectorInfo.endpoints.y2 - 7,
                  }}
                  className="pointer-events-auto absolute z-20 h-3.5 w-3.5 cursor-grab rounded-full border-2 border-indigo-600 bg-indigo-600 shadow-xs transition-transform hover:scale-125 active:cursor-grabbing"
                />
              </>
            )}
          </div>

          {/* Pen & Stabilo Canvas Layer on top so ink/highlights draw visibly over cards */}
          <canvas
            ref={canvasRef}
            className="pointer-events-none absolute inset-0 z-10 h-full w-full"
          />

          {/* Real-Time Teammate Live Cursors */}
          <LiveCursorsOverlay cursors={remoteCursors} viewport={viewport} />

          {/* Marquee Multi-Select Rectangle */}
          {marqueeBox && (
            <div
              className="pointer-events-none absolute z-10 rounded-sm border border-indigo-500 bg-indigo-500/10"
              style={{
                left: Math.min(marqueeBox.startX, marqueeBox.currentX),
                top: Math.min(marqueeBox.startY, marqueeBox.currentY),
                width: Math.abs(marqueeBox.currentX - marqueeBox.startX),
                height: Math.abs(marqueeBox.currentY - marqueeBox.startY),
              }}
            />
          )}

          {/* Custom Right-Click Canvas Context Menu */}
          {contextMenu && (
            <CanvasContextMenu
              x={contextMenu.x}
              y={contextMenu.y}
              selectedCount={selectedIds.length}
              selectedText={contextMenu.selectedText}
              hasSelectedNotes={Boolean(selectedNotesText)}
              hasClipboard={hasClipboard}
              isTaskGenerating={isTaskGenerating}
              hasAnyItems={elements.length > 0 || taskCards.length > 0}
              onCopySelectedText={() => {
                const textToCopy = contextMenu.selectedText;
                setContextMenu(null);
                if (textToCopy && navigator.clipboard) {
                  void navigator.clipboard
                    .writeText(textToCopy)
                    .catch(() => undefined);
                }
              }}
              onAskAiAboutText={() => {
                const snippet = contextMenu.selectedText;
                setContextMenu(null);
                if (!snippet) return;
                clearAgentError();
                setIsKarsaAiOpen(true);
                const visibleCenterScreenX =
                  stageSize.width >= 640
                    ? (stageSize.width - 390) / 2
                    : stageSize.width / 2;
                const origin = screenToWorld(
                  Math.max(120, visibleCenterScreenX),
                  stageSize.height / 2,
                  viewport,
                );
                void runCanvasAgentPrompt({
                  prompt: t(
                    `Explain "${snippet}" concisely and clearly based on the notes/documents in this workspace (do not create any objects on the canvas).`,
                    `Jelaskan secara ringkas dan mudah dipahami tentang "${snippet}" berdasarkan konteks catatan/dokumen di ruang kerja ini (tidak perlu membuat objek di kanvas).`,
                  ),
                  activeView: viewMode,
                  documentId: selectableDocs.some(
                    (doc) => doc.documentId === agentDocumentId,
                  )
                    ? agentDocumentId
                    : undefined,
                  selectedIds,
                  originX: origin.x,
                  originY: origin.y,
                });
              }}
              onActivateHighlighter={() => {
                setContextMenu(null);
                setSelectedIds([]);
                setActiveTool("highlighter");
              }}
              onCopySelected={() => {
                copySelectedItems();
                setContextMenu(null);
              }}
              onPasteHere={() => {
                const target = {
                  x: contextMenu.worldX,
                  y: contextMenu.worldY,
                };
                setContextMenu(null);
                void pasteClipboardItems(target);
              }}
              onAddStickyHere={() => {
                const now = new Date().toISOString();
                const id = createElementId();
                const height =
                  stickyVariant === "pill" ? 96 : DEFAULT_STICKY_HEIGHT;
                addElement({
                  id,
                  workspaceId: workspace.id,
                  type: "sticky",
                  posX: contextMenu.worldX - DEFAULT_STICKY_WIDTH / 2,
                  posY: contextMenu.worldY - height / 2,
                  payload: {
                    kind: "sticky",
                    content: "",
                    color: stickyColor,
                    ...(stickyVariant !== "classic"
                      ? { variant: stickyVariant }
                      : {}),
                    width: DEFAULT_STICKY_WIDTH,
                    height,
                  },
                  createdAt: now,
                  updatedAt: now,
                });
                selectSingle(id);
                setNewlyCreatedId(id);
                setActiveTool("select");
                setContextMenu(null);
              }}
              onAddTextHere={() => {
                const now = new Date().toISOString();
                const id = createElementId();
                addElement({
                  id,
                  workspaceId: workspace.id,
                  type: "text",
                  posX: contextMenu.worldX - 16,
                  posY: contextMenu.worldY - textSize,
                  payload: {
                    kind: "text",
                    content: "",
                    fontSize: textSize,
                    color: inkColor,
                  },
                  createdAt: now,
                  updatedAt: now,
                });
                selectSingle(id);
                setNewlyCreatedId(id);
                setActiveTool("select");
                setContextMenu(null);
              }}
              onOpenManualTask={() => {
                setContextMenu(null);
                clearTaskError();
                setIsManualTaskOpen(true);
              }}
              onOpenKarsaAi={() => {
                setContextMenu(null);
                clearAgentError();
                setIsKarsaAiOpen(true);
              }}
              onDuplicateSelected={() => {
                setContextMenu(null);
                void duplicateSelectedItems();
              }}
              onBringToFront={() => {
                setContextMenu(null);
                bringSelectedToFront();
              }}
              onGenerateTaskFromSelection={() => {
                setContextMenu(null);
                void handleGenerateTaskFromSelection();
              }}
              onDeleteSelected={() => {
                setContextMenu(null);
                deleteSelectedItems();
              }}
              onSelectAll={() => {
                const allIds = [
                  ...elementsRef.current.map((el) => el.id),
                  ...taskCardsRef.current.map((card) => card.id),
                ];
                setActiveTool("select");
                setSelectedIds(allIds);
                setContextMenu(null);
              }}
              onFitToContent={() => {
                setContextMenu(null);
                handleFitToContent();
              }}
              onResetZoom={() => {
                setContextMenu(null);
                handleResetZoom100();
              }}
              onExportPng={() => {
                setContextMenu(null);
                handleExportCanvasPng();
              }}
            />
          )}

          {/* Non-intrusive Empty Canvas Hint */}
          {elements.length === 0 && taskCards.length === 0 && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 pb-16 sm:pb-0">
              <div className="max-w-xs text-center">
                <p className="text-sm font-medium text-zinc-500">
                  {t("Canvas is empty", "Kanvas masih kosong")}
                </p>
                <p className="mt-1 text-xs text-zinc-400">
                  {isReadOnly
                    ? t(
                        "There are no notes or task cards on this canvas yet.",
                        "Belum ada catatan atau kartu tugas di kanvas ini.",
                      )
                    : t(
                        "Pick a tool on the left, drop a PDF, or paste text to start.",
                        "Pilih alat di kiri, drop file PDF, atau tempel teks untuk mulai.",
                      )}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Selected Connector Edit Pill (Color, Curve, Line Style, Arrow Heads, Label, Delete) */}
        {selectedConnectorInfo && (
          <div
            onPointerDown={(event) => event.stopPropagation()}
            className="animate-modal-in absolute top-3 left-1/2 z-20 flex max-w-[calc(100vw-24px)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white/95 px-3 py-1.5 text-xs shadow-sm backdrop-blur-xs sm:top-4 sm:flex-nowrap"
          >
            <div className="flex items-center gap-1.5">
              {INK_COLORS.map((color) => {
                const colorLabel = locale === "id" ? color.labelId : color.label;
                return (
                  <button
                    key={color.id}
                    type="button"
                    onClick={() =>
                      updateElementPayload(
                        selectedConnectorInfo.element.id,
                        {
                          ...selectedConnectorInfo.element.payload,
                          color: color.hex,
                        },
                        0,
                      )
                    }
                    title={t(`Arrow color ${colorLabel}`, `Warna panah ${colorLabel}`)}
                    aria-label={t(
                      `Change arrow color to ${colorLabel}`,
                      `Ubah warna panah ke ${colorLabel}`,
                    )}
                    className={`h-4 w-4 cursor-pointer rounded-full transition-transform ${
                      (
                        selectedConnectorInfo.element.payload.color ?? "#4f46e5"
                      ).toLowerCase() === color.hex
                        ? "scale-110 ring-2 ring-indigo-600 ring-offset-1"
                        : "hover:scale-105"
                    }`}
                    style={{ backgroundColor: color.hex }}
                  />
                );
              })}
              <CustomColorSwatch
                size="sm"
                value={selectedConnectorInfo.element.payload.color ?? "#4f46e5"}
                isActive={
                  !INK_COLORS.some(
                    (c) =>
                      c.hex ===
                      (
                        selectedConnectorInfo.element.payload.color ?? "#4f46e5"
                      ).toLowerCase(),
                  )
                }
                label={t("Pick custom arrow color", "Pilih warna panah bebas")}
                onChange={(hex) =>
                  updateElementPayload(
                    selectedConnectorInfo.element.id,
                    {
                      ...selectedConnectorInfo.element.payload,
                      color: hex,
                    },
                    0,
                  )
                }
              />
            </div>

            <div className="h-4 w-px bg-zinc-200" aria-hidden="true" />

            <ConnectorStyleControls
              compact
              curve={selectedConnectorInfo.element.payload.curve ?? "straight"}
              lineStyle={
                selectedConnectorInfo.element.payload.lineStyle ?? "solid"
              }
              arrowHeads={
                selectedConnectorInfo.element.payload.arrowHeads ?? "end"
              }
              onChangeCurve={(curve) =>
                updateElementPayload(
                  selectedConnectorInfo.element.id,
                  { ...selectedConnectorInfo.element.payload, curve },
                  0,
                )
              }
              onChangeLineStyle={(lineStyle) =>
                updateElementPayload(
                  selectedConnectorInfo.element.id,
                  { ...selectedConnectorInfo.element.payload, lineStyle },
                  0,
                )
              }
              onChangeArrowHeads={(arrowHeads) =>
                updateElementPayload(
                  selectedConnectorInfo.element.id,
                  { ...selectedConnectorInfo.element.payload, arrowHeads },
                  0,
                )
              }
            />

            <div className="h-4 w-px bg-zinc-200" aria-hidden="true" />
            <input
              type="text"
              maxLength={60}
              value={selectedConnectorInfo.element.payload.label ?? ""}
              onChange={(event) =>
                updateElementPayload(selectedConnectorInfo.element.id, {
                  ...selectedConnectorInfo.element.payload,
                  label: event.target.value,
                })
              }
              placeholder="Label..."
              aria-label={t("Connector arrow label", "Label panah penghubung")}
              className="h-7 w-24 rounded-md border border-zinc-200 bg-zinc-50 px-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-500 focus:bg-white focus:outline-none sm:w-32"
            />
            <button
              type="button"
              onClick={() => removeElementById(selectedConnectorInfo.element.id)}
              title={t("Delete arrow (Del)", "Hapus panah (Del)")}
              aria-label={t("Delete arrow", "Hapus panah")}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Multi-Selection Floating Action Pill */}
        {selectedIds.length > 1 && effectiveTool === "select" && (
          <div
            onPointerDown={(event) => event.stopPropagation()}
            className="animate-modal-in absolute top-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white/95 px-3 py-1.5 text-xs shadow-sm backdrop-blur-xs sm:top-4"
          >
            <span className="pr-1 font-medium tabular-nums text-zinc-700">
              {t(
                `${selectedIds.length} selected`,
                `${selectedIds.length} objek dipilih`,
              )}
            </span>
            <div className="h-3.5 w-px bg-zinc-200" aria-hidden="true" />
            {selectedNotesText && (
              <button
                type="button"
                disabled={isTaskGenerating}
                onClick={() => void handleGenerateTaskFromSelection()}
                title={t(
                  "Turn selected notes into an Actionable Task Card with Karsa AI",
                  "Ubah catatan yang dipilih menjadi Actionable Task Card dengan Karsa AI",
                )}
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md bg-indigo-600 px-2.5 font-medium text-white transition-colors hover:bg-indigo-700 disabled:opacity-60"
              >
                <Wand2 className="h-3.5 w-3.5" />
                <span>
                  {isTaskGenerating
                    ? t("Processing...", "Memproses...")
                    : t("Turn into AI Task", "Jadikan Task AI")}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={tidyUpSelectedItems}
              title={t(
                "Arrange selected objects into a clean grid",
                "Rapikan susunan objek terpilih menjadi grid",
              )}
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-2 font-medium text-zinc-700 transition-colors hover:bg-zinc-100"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>{t("Tidy up", "Rapikan")}</span>
            </button>
            <button
              type="button"
              onClick={() => void duplicateSelectedItems()}
              title={t(
                "Duplicate selected objects (Ctrl+D)",
                "Duplikat objek terpilih (Ctrl+D)",
              )}
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-2 font-medium text-zinc-700 transition-colors hover:bg-zinc-100"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>{t("Duplicate", "Duplikat")}</span>
            </button>
            <button
              type="button"
              onClick={deleteSelectedItems}
              title={t(
                "Delete selected objects (Del)",
                "Hapus objek terpilih (Del)",
              )}
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-2 font-medium text-red-600 transition-colors hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{t("Delete", "Hapus")}</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              aria-label={t("Clear selection", "Batalkan pilihan")}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Responsive Floating Toolbar (hidden in read-only Viewer mode) */}
        {!isReadOnly && (
          <CanvasToolbar
            activeTool={effectiveTool}
            onSelectTool={(tool) => {
              setActiveTool(tool);
              setIsTemplatesOpen(false);
              if (tool !== "select") {
                setSelectedIds([]);
              }
            }}
            inkColor={inkColor}
            onChangeInkColor={setInkColor}
            highlighterColor={highlighterColor}
            onChangeHighlighterColor={setHighlighterColor}
            highlighterWidth={highlighterWidth}
            onChangeHighlighterWidth={setHighlighterWidth}
            strokeWidth={strokeWidth}
            onChangeStrokeWidth={setStrokeWidth}
            stickyColor={stickyColor}
            onChangeStickyColor={setStickyColor}
            stickyVariant={stickyVariant}
            onChangeStickyVariant={setStickyVariant}
            textSize={textSize}
            onChangeTextSize={setTextSize}
            connectorCurve={connectorCurve}
            onChangeConnectorCurve={setConnectorCurve}
            connectorLineStyle={connectorLineStyle}
            onChangeConnectorLineStyle={setConnectorLineStyle}
            connectorArrowHeads={connectorArrowHeads}
            onChangeConnectorArrowHeads={setConnectorArrowHeads}
            eraserMode={eraserMode}
            onChangeEraserMode={setEraserMode}
            strokeCount={strokes.length}
            totalItemCount={elements.length + taskCards.length}
            onClearAllStrokes={handleClearAllStrokes}
            onClearEntireCanvas={handleClearEntireCanvas}
            canUndo={undoStack.length > 0}
            canRedo={redoStack.length > 0}
            onUndo={handleUndo}
            onRedo={handleRedo}
            isTemplatesOpen={isTemplatesOpen}
            onToggleTemplates={() => setIsTemplatesOpen((prev) => !prev)}
            onCreateTaskClick={() => {
              setIsTemplatesOpen(false);
              clearTaskError();
              setIsManualTaskOpen(true);
            }}
            onUploadClick={() => {
              setIsTemplatesOpen(false);
              fileInputRef.current?.click();
            }}
            isKarsaAiOpen={isKarsaAiOpen}
            onKarsaAiClick={() => {
              setIsTemplatesOpen(false);
              clearAgentError();
              setIsKarsaAiOpen((prev) => !prev);
            }}
          />
        )}

        {/* Insert Study Template Popover */}
        {isTemplatesOpen && (
          <div
            onPointerDown={(event) => event.stopPropagation()}
            className="animate-modal-in fixed bottom-[72px] left-1/2 z-30 w-[calc(100vw-24px)] max-w-xs -translate-x-1/2 rounded-xl border border-zinc-200 bg-white/95 p-3 shadow-md backdrop-blur-xs sm:absolute sm:top-1/2 sm:bottom-auto sm:left-[72px] sm:w-72 sm:translate-x-0 sm:-translate-y-1/2"
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-900">
                {t("Insert Study Template", "Sisipkan Template Belajar")}
              </span>
              <button
                type="button"
                onClick={() => setIsTemplatesOpen(false)}
                aria-label={t("Close template list", "Tutup daftar template")}
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="max-h-[60dvh] space-y-1.5 overflow-y-auto pr-0.5">
              {canvasTemplates
                .filter((tmpl) => tmpl.id !== "blank")
                .map((template) => {
                  const Icon = TEMPLATE_ICON_MAP[template.id];
                  return (
                    <button
                      key={template.id}
                      type="button"
                      onClick={() => handleInsertTemplate(template.id)}
                      className="group flex w-full cursor-pointer items-start gap-2.5 rounded-lg border border-zinc-200/80 bg-white p-2.5 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50/40"
                    >
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-zinc-100 text-zinc-600 transition-colors group-hover:bg-indigo-100 group-hover:text-indigo-600">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-zinc-900">
                          {template.title}
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-snug text-zinc-500">
                          {template.description}
                        </span>
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>
        )}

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
              {t(
                "Drop file here to upload (PDF or text)",
                "Lepas file di sini untuk mengunggah (PDF atau teks)",
              )}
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

        {viewMode === "board" && (
          <div className="absolute inset-0 z-25 bg-zinc-50">
            <TaskBoardView
              taskCards={taskCards}
              members={workspaceMembers}
              currentUserName={user.name}
              isKarsaAiOpen={isKarsaAiOpen}
              readOnly={isReadOnly}
              onUpdateTask={(taskId, patch) =>
                void syncUpdateTask(taskId, patch)
              }
              onDeleteTask={(taskId) => {
                setSelectedIds((prev) => prev.filter((id) => id !== taskId));
                void syncDeleteTask(taskId);
              }}
              onQuickCreateTask={async (input) => {
                const pos = getNextTaskPosition();
                const created = await createManualTask({
                  title: input.title,
                  status: input.status,
                  courseTag: input.courseTag,
                  subtasks: [],
                  ...pos,
                });
                if (!created) return false;
                emitTaskCreate(created);
                return true;
              }}
              onDuplicateTask={async (card) => {
                const baseTitle = card.title.slice(0, 148).trim();
                const created = await createManualTask({
                  title: `${baseTitle} ${t("(Copy)", "(Salinan)")}`,
                  courseTag: card.courseTag,
                  deadline: card.deadline,
                  status: card.status,
                  subtasks: card.subtasks.map((sub) => ({
                    ...sub,
                    id: crypto.randomUUID(),
                  })),
                  posX: card.posX + 36,
                  posY: card.posY + 36,
                });
                if (created) {
                  emitTaskCreate(created);
                }
              }}
              onApplyBoardTemplate={handleApplyBoardTemplate}
              onFocusCardInCanvas={(taskId) => {
                setViewMode("canvas");
                selectSingle(taskId);
                setActiveTool("select");
                focusOnCanvasIds([taskId]);
              }}
              onOpenManualTask={() => {
                clearTaskError();
                setIsManualTaskOpen(true);
              }}
              onOpenKarsaAi={() => {
                clearAgentError();
                setIsKarsaAiOpen(true);
              }}
            />
          </div>
        )}

        {isManualTaskOpen && (
          <ManualTaskDialog
            isSubmitting={isTaskGenerating}
            error={taskError}
            onClose={() => setIsManualTaskOpen(false)}
            onCreateManual={async (input) => {
              const pos = getNextTaskPosition();
              const created = await createManualTask({ ...input, ...pos });
              if (created) {
                emitTaskCreate(created);
                selectSingle(created.id);
                setActiveTool("select");
                setIsManualTaskOpen(false);
              }
            }}
          />
        )}

        {isKarsaAiOpen && (
          <KarsaAiPanel
            activeView={viewMode}
            documents={selectableDocs}
            selectedDocId={
              selectableDocs.some((doc) => doc.documentId === agentDocumentId)
                ? agentDocumentId
                : ""
            }
            onSelectDocId={setAgentDocumentId}
            onUploadDocumentClick={() => fileInputRef.current?.click()}
            noteCount={canvasNoteCount}
            selectedCount={selectedIds.length}
            memberCount={workspaceMembers.length}
            messages={agentMessages}
            isRunningAgent={isAgentRunning}
            agentError={agentError}
            onResetChat={resetAgentConversation}
            onClose={() => setIsKarsaAiOpen(false)}
            onOpenManualTask={() => {
              clearTaskError();
              setIsManualTaskOpen(true);
            }}
            onSendPrompt={async ({ prompt, documentId }) => {
              const visibleCenterScreenX =
                stageSize.width >= 640
                  ? (stageSize.width - 390) / 2
                  : stageSize.width / 2;
              const origin = screenToWorld(
                Math.max(120, visibleCenterScreenX),
                stageSize.height / 2,
                viewport,
              );
              const result = await runCanvasAgentPrompt({
                prompt,
                activeView: viewMode,
                documentId,
                selectedIds,
                originX: origin.x,
                originY: origin.y,
              });
              if (!result) return;

              if (result.createdElements.length > 0) {
                setElements((prev) => [...prev, ...result.createdElements]);
              }
              if (result.createdTaskCards.length > 0) {
                appendTaskCards(result.createdTaskCards);
              }
              emitSyncBatch({
                elements: result.createdElements,
                taskCards: result.createdTaskCards,
              });

              const newIds = [
                ...result.createdElements.map((el) => el.id),
                ...result.createdTaskCards.map((card) => card.id),
              ];
              if (newIds.length > 0) {
                setSelectedIds(newIds.length === 1 ? newIds : []);
                setActiveTool("select");
                focusOnCanvasIds(
                  newIds,
                  result.createdElements,
                  result.createdTaskCards,
                );
              }
            }}
            onFocusCreatedIds={(ids) => {
              setViewMode("canvas");
              setSelectedIds(ids.length === 1 ? ids : []);
              setActiveTool("select");
              focusOnCanvasIds(ids);
            }}
            onPinReplyToCanvas={handlePinAgentReplyToCanvas}
          />
        )}

        <CanvasZoomControls
          zoom={viewport.zoom}
          bgPattern={bgPattern}
          hasContent={elements.length > 0 || taskCards.length > 0}
          isFullscreen={isFullscreen}
          isExportMenuOpen={isExportMenuOpen}
          isShortcutsOpen={isShortcutsOpen}
          markdownCopied={markdownCopied}
          onZoomStep={handleZoomStep}
          onResetZoom100={handleResetZoom100}
          onCycleBgPattern={() =>
            setBgPattern((prev) => cycleCanvasBgPattern(prev))
          }
          onToggleExportMenu={() => {
            setIsShortcutsOpen(false);
            setIsExportMenuOpen((prev) => !prev);
          }}
          onCloseExportMenu={() => setIsExportMenuOpen(false)}
          onExportPng={handleExportCanvasPng}
          onExportPdfPrint={handleExportPdfPrint}
          onExportMarkdown={handleExportMarkdown}
          onCopyMarkdown={() => void handleCopyMarkdown()}
          onFitToContent={handleFitToContent}
          onToggleFullscreen={() => void handleToggleFullscreen()}
          onToggleShortcuts={() => {
            setIsExportMenuOpen(false);
            setIsShortcutsOpen((prev) => !prev);
          }}
          onCloseShortcuts={() => setIsShortcutsOpen(false)}
        />
        {isShareModalOpen && (
          <ShareWorkspaceModal
            workspace={{ ...workspaceMeta, title: workspaceTitle }}
            currentUserId={user.id}
            members={workspaceMembers}
            onlineUserIds={onlineUserIdSet}
            onClose={() => setIsShareModalOpen(false)}
            onWorkspaceChange={(nextWorkspace) => {
              setWorkspaceMeta(nextWorkspace);
              setWorkspaceTitle(nextWorkspace.title);
              setDraftWorkspaceTitle(nextWorkspace.title);
            }}
            onMembersChange={(nextMembers) => {
              setSyncedMembers(nextMembers);
            }}
            onSelfLeave={() => {
              setIsShareModalOpen(false);
              router.push("/dashboard");
            }}
          />
        )}
      </div>
    </div>
  );
}
