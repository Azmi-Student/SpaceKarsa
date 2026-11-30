"use client";

import {
  ArrowUpDown,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  FolderKanban,
  LayoutGrid,
  Link2,
  Plus,
  Search,
  Trash2,
  Users,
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
  type FormEvent,
} from "react";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { getUserInitials } from "@/lib/format";
import { useI18n } from "@/lib/i18n/context";
import type { SessionUser } from "@/modules/auth/auth.schema";
import { LogoutButton } from "@/modules/auth/components/LogoutButton";
import { getCanvasTemplateList } from "@/modules/canvas/canvas.templates";
import { TemplateThumbnail } from "@/modules/canvas/components/TemplateThumbnail";
import type {
  WorkspaceSummary,
  WorkspaceTemplate,
} from "../workspaces.schema";
import { WorkspaceCard } from "./WorkspaceCard";

type WorkspaceFilter = "all" | "owned" | "shared";
type WorkspaceSort = "updated" | "title" | "oldest";

interface DashboardShellProps {
  user: SessionUser;
  initialWorkspaces: WorkspaceSummary[];
}

interface WorkspaceApiResponse {
  ok: boolean;
  data?: {
    workspace?: WorkspaceSummary;
  };
  error?: {
    message?: string;
  };
}

interface WorkspacesListApiResponse {
  ok: boolean;
  data?: {
    workspaces?: WorkspaceSummary[];
  };
}

async function fetchWorkspaceSummaries(): Promise<WorkspaceSummary[] | null> {
  const response = await fetch("/api/workspaces", { cache: "no-store" });
  if (!response.ok) return null;
  const body = (await response.json()) as WorkspacesListApiResponse;
  return body.ok && Array.isArray(body.data?.workspaces)
    ? body.data.workspaces
    : null;
}

interface JoinApiResponse {
  ok: boolean;
  data?: {
    workspaceId: string;
    title: string;
  };
  error?: {
    message?: string;
  };
}

export function DashboardShell({
  user,
  initialWorkspaces,
}: DashboardShellProps) {
  const router = useRouter();
  const { locale, t } = useI18n();
  const starterTemplates = useMemo(
    () => getCanvasTemplateList(locale),
    [locale],
  );
  const [showAllEmptyTemplates, setShowAllEmptyTemplates] = useState(false);
  const visibleEmptyTemplates = showAllEmptyTemplates
    ? starterTemplates
    : starterTemplates.slice(0, 4);
  const [workspaces, setWorkspaces] =
    useState<WorkspaceSummary[]>(initialWorkspaces);
  const isFetchingWorkspacesRef = useRef(false);
  const lastFetchedAtRef = useRef(0);

  const refreshWorkspaces = useCallback(async (force = false) => {
    if (isFetchingWorkspacesRef.current) return;
    const now = Date.now();
    if (!force && now - lastFetchedAtRef.current < 2000) return;

    isFetchingWorkspacesRef.current = true;
    try {
      const nextWorkspaces = await fetchWorkspaceSummaries();
      if (nextWorkspaces) {
        setWorkspaces(nextWorkspaces);
        lastFetchedAtRef.current = Date.now();
      }
    } catch {
      // Keep current dashboard list if network is temporarily unavailable
    } finally {
      isFetchingWorkspacesRef.current = false;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function fetchOnMount() {
      if (isFetchingWorkspacesRef.current) return;
      isFetchingWorkspacesRef.current = true;
      try {
        const nextWorkspaces = await fetchWorkspaceSummaries();
        if (!cancelled && nextWorkspaces) {
          setWorkspaces(nextWorkspaces);
          lastFetchedAtRef.current = Date.now();
        }
      } catch {
        // Keep SSR workspace list if network is temporarily unavailable
      } finally {
        isFetchingWorkspacesRef.current = false;
      }
    }

    void fetchOnMount();

    const handleFocus = () => {
      void refreshWorkspaces();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void refreshWorkspaces();
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshWorkspaces();
      }
    }, 15_000);

    return () => {
      cancelled = true;
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.clearInterval(intervalId);
    };
  }, [refreshWorkspaces]);

  function handleSelectFilter(filter: WorkspaceFilter) {
    setActiveFilter(filter);
    void refreshWorkspaces();
  }

  const [activeFilter, setActiveFilter] = useState<WorkspaceFilter>("all");
  const [sortBy, setSortBy] = useState<WorkspaceSort>("updated");
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [selectedTemplate, setSelectedTemplate] =
    useState<WorkspaceTemplate>("blank");
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [joinLinkInput, setJoinLinkInput] = useState("");
  const [joinError, setJoinError] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedWorkspaceIds, setSelectedWorkspaceIds] = useState<string[]>(
    [],
  );
  const [pendingDeleteTargets, setPendingDeleteTargets] = useState<
    WorkspaceSummary[] | null
  >(null);
  const [isDeletingWorkspaces, setIsDeletingWorkspaces] = useState(false);
  const [creatingLabel, setCreatingLabel] = useState<string | null>(null);
  const [showAllTemplates, setShowAllTemplates] = useState(false);
  const templateStripRef = useRef<HTMLDivElement | null>(null);
  const [stripScrollState, setStripScrollState] = useState({
    canLeft: false,
    canRight: true,
  });
  const [isLeavingGuest, setIsLeavingGuest] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const syncTemplateStripScroll = useCallback(() => {
    const el = templateStripRef.current;
    if (!el) return;
    const canLeft = el.scrollLeft > 4;
    const canRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setStripScrollState((prev) =>
      prev.canLeft === canLeft && prev.canRight === canRight
        ? prev
        : { canLeft, canRight },
    );
  }, []);

  useEffect(() => {
    if (showAllTemplates) return;
    syncTemplateStripScroll();
    window.addEventListener("resize", syncTemplateStripScroll);
    return () => window.removeEventListener("resize", syncTemplateStripScroll);
  }, [showAllTemplates, syncTemplateStripScroll, workspaces.length]);

  function scrollTemplateStrip(direction: -1 | 1) {
    templateStripRef.current?.scrollBy({
      left: direction * 380,
      behavior: "smooth",
    });
  }

  async function handleSwitchFromGuest() {
    setIsLeavingGuest(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      window.location.assign(
        new URL("/login?mode=register", window.location.origin).toString(),
      );
    } finally {
      setIsLeavingGuest(false);
    }
  }

  const isCreating = creatingLabel !== null;

  const counts = useMemo(() => {
    const owned = workspaces.filter((w) => w.accessRole === "creator").length;
    const shared = workspaces.length - owned;
    return { all: workspaces.length, owned, shared };
  }, [workspaces]);

  const filteredWorkspaces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = workspaces.filter((workspace) => {
      if (activeFilter === "owned" && workspace.accessRole !== "creator") {
        return false;
      }
      if (activeFilter === "shared" && workspace.accessRole === "creator") {
        return false;
      }
      if (q && !workspace.title.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "title") {
        return a.title.localeCompare(b.title, locale === "id" ? "id" : "en");
      }
      if (sortBy === "oldest") {
        return (
          new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()
        );
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [workspaces, activeFilter, searchQuery, sortBy, locale]);

  async function createAndOpenWorkspace(
    title: string,
    template: WorkspaceTemplate,
    label: string,
  ) {
    setCreatingLabel(label);
    setBannerError(null);

    try {
      const response = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || "Untitled Canvas",
          template,
        }),
      });
      const body = (await response.json()) as WorkspaceApiResponse;

      if (!response.ok || !body.ok || !body.data?.workspace) {
        setBannerError(
          body.error?.message ??
            t("Failed to create canvas.", "Gagal membuat kanvas baru."),
        );
        return;
      }

      const createdWorkspace = body.data.workspace;
      setWorkspaces((prev) => [createdWorkspace, ...prev]);
      setNewTitle("");
      setSelectedTemplate("blank");
      setIsCreateModalOpen(false);
      router.push(`/workspace/${createdWorkspace.id}`);
    } catch {
      setBannerError(
        t(
          "Connection error while creating canvas.",
          "Koneksi bermasalah saat membuat kanvas.",
        ),
      );
    } finally {
      setCreatingLabel(null);
    }
  }

  async function handleCreateFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fallbackName =
      starterTemplates.find((item) => item.id === selectedTemplate)
        ?.defaultName ?? "Untitled Canvas";
    await createAndOpenWorkspace(
      newTitle.trim() || fallbackName,
      selectedTemplate,
      "modal",
    );
  }

  const deletableVisibleIds = useMemo(
    () =>
      filteredWorkspaces
        .filter((workspace) => workspace.accessRole === "creator")
        .map((workspace) => workspace.id),
    [filteredWorkspaces],
  );

  const selectedIdSet = useMemo(
    () => new Set(selectedWorkspaceIds),
    [selectedWorkspaceIds],
  );

  const allVisibleSelected =
    deletableVisibleIds.length > 0 &&
    deletableVisibleIds.every((id) => selectedIdSet.has(id));

  function toggleSelectionMode() {
    setIsSelectionMode((prev) => !prev);
    setSelectedWorkspaceIds([]);
  }

  function handleToggleSelectWorkspace(id: string) {
    setSelectedWorkspaceIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function handleToggleSelectAllVisible() {
    if (allVisibleSelected) {
      setSelectedWorkspaceIds([]);
    } else {
      setSelectedWorkspaceIds(deletableVisibleIds);
    }
  }

  function openBulkDeletePopup() {
    const targets = workspaces.filter((w) => selectedIdSet.has(w.id));
    if (targets.length === 0) return;
    setPendingDeleteTargets(targets);
  }

  async function handleConfirmDeletePopup() {
    if (
      !pendingDeleteTargets ||
      pendingDeleteTargets.length === 0 ||
      isDeletingWorkspaces
    ) {
      return;
    }

    setIsDeletingWorkspaces(true);
    setBannerError(null);

    try {
      const results = await Promise.allSettled(
        pendingDeleteTargets.map(async (target) => {
          const response = await fetch(`/api/workspaces/${target.id}`, {
            method: "DELETE",
          });
          if (!response.ok) {
            throw new Error(target.id);
          }
          return target.id;
        }),
      );

      const deletedIds = new Set<string>();
      let failedCount = 0;

      for (const result of results) {
        if (result.status === "fulfilled") {
          deletedIds.add(result.value);
        } else {
          failedCount += 1;
        }
      }

      if (deletedIds.size > 0) {
        setWorkspaces((prev) => prev.filter((item) => !deletedIds.has(item.id)));
        setSelectedWorkspaceIds((prev) =>
          prev.filter((id) => !deletedIds.has(id)),
        );
      }

      if (failedCount > 0) {
        setBannerError(
          failedCount === 1
            ? t(
                "Failed to delete canvas. Please try again.",
                "Gagal menghapus kanvas. Silakan coba lagi.",
              )
            : t(
                `${failedCount} canvases failed to delete. Please try again.`,
                `${failedCount} kanvas gagal dihapus. Silakan coba lagi.`,
              ),
        );
      }

      setPendingDeleteTargets(null);
      if (isSelectionMode) {
        setIsSelectionMode(false);
        setSelectedWorkspaceIds([]);
      }
    } finally {
      setIsDeletingWorkspaces(false);
    }
  }

  async function handleJoinFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = joinLinkInput.trim();
    if (!trimmed) return;

    setIsJoining(true);
    setJoinError(null);

    try {
      const response = await fetch("/api/workspaces/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ linkOrToken: trimmed }),
      });
      const body = (await response.json()) as JoinApiResponse;

      if (!response.ok || !body.ok || !body.data?.workspaceId) {
        setJoinError(
          body.error?.message ??
            t(
              "Invalid Share Link or workspace not found.",
              "Share Link tidak valid atau tidak ditemukan.",
            ),
        );
        return;
      }

      setJoinLinkInput("");
      setIsJoinModalOpen(false);
      router.push(`/workspace/${body.data.workspaceId}`);
      router.refresh();
    } catch {
      setJoinError(
        t(
          "Connection error while joining canvas.",
          "Koneksi bermasalah saat bergabung ke kanvas.",
        ),
      );
    } finally {
      setIsJoining(false);
    }
  }

  async function handleRenameWorkspace(id: string, title: string) {
    setBannerError(null);
    const response = await fetch(`/api/workspaces/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
    const body = (await response.json()) as WorkspaceApiResponse;

    if (!response.ok || !body.ok || !body.data?.workspace) {
      setBannerError(
        body.error?.message ??
          t("Failed to rename canvas.", "Gagal mengubah nama kanvas."),
      );
      return;
    }

    const updated = body.data.workspace;
    setWorkspaces((prev) =>
      prev.map((item) => (item.id === id ? updated : item)),
    );
  }

  const navItems: Array<{
    id: WorkspaceFilter;
    label: string;
    shortLabel: string;
    count: number;
    icon: typeof LayoutGrid;
  }> = [
    {
      id: "all",
      label: t("All Canvases", "Semua Kanvas"),
      shortLabel: t("All", "Semua"),
      count: counts.all,
      icon: LayoutGrid,
    },
    {
      id: "owned",
      label: t("My Canvases", "Kanvas Saya"),
      shortLabel: t("Mine", "Milik Saya"),
      count: counts.owned,
      icon: FolderKanban,
    },
    {
      id: "shared",
      label: t("Shared with Me", "Dibagikan ke Saya"),
      shortLabel: t("Shared", "Bersama"),
      count: counts.shared,
      icon: Users,
    },
  ];

  const recentWorkspaces = useMemo(
    () =>
      [...workspaces]
        .sort(
          (a, b) =>
            new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
        )
        .slice(0, 4),
    [workspaces],
  );

  const activeHeading =
    navItems.find((item) => item.id === activeFilter)?.label ??
    t("All Canvases", "Semua Kanvas");

  return (
    <div className="flex min-h-dvh flex-1 overflow-x-clip bg-white">
      {/* Desktop / Tablet Landscape Full Sidebar (>= 1024px) */}
      <aside className="hidden w-60 shrink-0 border-r border-zinc-200/80 bg-zinc-50/75 lg:block">
        <div className="sticky top-0 flex h-dvh flex-col justify-between p-4">
          <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto pr-0.5">
            <div className="px-1.5 pt-0.5">
              <Link
                href="/"
                title={t("Back to SpaceKarsa Home", "Kembali ke Beranda SpaceKarsa")}
                className="inline-flex rounded-lg transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600/30"
              >
                <BrandMark showSubtitle size="sm" />
              </Link>
            </div>

            <div className="space-y-1.5">
              <p className="px-2.5 text-xs font-medium text-zinc-400">
                {t("Workspaces", "Ruang Kerja")}
              </p>
              <nav
                className="space-y-0.5"
                aria-label={t("Workspace filter", "Filter ruang kerja")}
              >
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeFilter === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectFilter(item.id)}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-sm transition-colors ${
                        isActive
                          ? "bg-white font-medium text-zinc-900 shadow-2xs ring-1 ring-zinc-200/80"
                          : "text-zinc-600 hover:bg-zinc-200/50 hover:text-zinc-900"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon
                          className={`h-4 w-4 ${
                            isActive ? "text-indigo-600" : "text-zinc-400"
                          }`}
                        />
                        <span>{item.label}</span>
                      </span>
                      <span
                        className={`text-xs tabular-nums ${
                          isActive
                            ? "font-medium text-zinc-700"
                            : "text-zinc-400"
                        }`}
                      >
                        {item.count}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {recentWorkspaces.length > 0 && (
              <div className="space-y-1.5 border-t border-zinc-200/70 pt-4">
                <p className="px-2.5 text-xs font-medium text-zinc-400">
                  {t("Recently opened", "Terakhir dibuka")}
                </p>
                <nav
                  className="space-y-0.5"
                  aria-label={t("Recently opened canvases", "Kanvas terakhir dibuka")}
                >
                  {recentWorkspaces.map((workspace) => (
                    <Link
                      key={workspace.id}
                      href={`/workspace/${workspace.id}`}
                      className="group flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-200/50 hover:text-zinc-900"
                    >
                      <Clock className="h-3.5 w-3.5 shrink-0 text-zinc-400 transition-colors group-hover:text-indigo-600" />
                      <span className="truncate">{workspace.title}</span>
                    </Link>
                  ))}
                </nav>
              </div>
            )}
          </div>

          <div className="space-y-2.5 border-t border-zinc-200/80 pt-3">
            <div className="flex items-center justify-between px-2">
              <span className="text-[11px] font-medium text-zinc-400">
                {t("Language", "Bahasa")}
              </span>
              <LanguageSwitcher compact />
            </div>

            <div className="flex items-center justify-between gap-2 rounded-lg px-1.5 py-1">
              <div className="flex min-w-0 items-center gap-2.5">
                {user.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    referrerPolicy="no-referrer"
                    className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-zinc-200"
                  />
                ) : (
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-xs font-medium text-white">
                    {getUserInitials(user.name)}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-zinc-900">
                    {user.name}
                  </p>
                  <p className="truncate text-xs text-zinc-500">
                    {user.isGuest ? t("Demo Mode", "Mode Demo") : user.email}
                  </p>
                </div>
              </div>
              <LogoutButton iconOnly />
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Surface */}
      <div className="flex min-w-0 flex-1 flex-col bg-white">
        {/* Mobile & Tablet Portrait Top Identity Bar (< 1024px) */}
        <div className="flex items-center justify-between border-b border-zinc-200/80 bg-white px-4 py-3 sm:px-6 lg:hidden">
          <Link
            href="/"
            className="inline-flex rounded-lg transition-opacity hover:opacity-80"
          >
            <BrandMark size="sm" />
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
            <div className="flex items-center gap-2">
              {user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-zinc-200"
                />
              ) : (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-xs font-medium text-white">
                  {getUserInitials(user.name)}
                </span>
              )}
              <span className="hidden max-w-[140px] truncate text-xs font-medium text-zinc-700 sm:inline">
                {user.name}
              </span>
            </div>
            <LogoutButton iconOnly />
          </div>
        </div>

        {/* Workspace Toolbar Header */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 bg-white/95 px-4 py-3.5 backdrop-blur-xs sm:px-6 lg:px-8">
          <div className="flex items-baseline gap-2.5">
            <h1 className="text-base font-semibold tracking-tight text-zinc-900 sm:text-lg">
              {activeHeading}
            </h1>
            <span className="text-xs tabular-nums text-zinc-400">
              {filteredWorkspaces.length}{" "}
              {t(
                filteredWorkspaces.length === 1 ? "board" : "boards",
                "papan",
              )}
            </span>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            {workspaces.length > 0 && (
              <>
                <div className="relative min-w-[160px] flex-1 sm:w-56 sm:flex-none">
                  <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder={t("Search canvases...", "Cari kanvas...")}
                    className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50/70 pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 transition-colors focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/15 lg:h-9"
                  />
                </div>

                <div className="relative shrink-0">
                  <ArrowUpDown className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                  <select
                    value={sortBy}
                    onChange={(event) =>
                      setSortBy(event.target.value as WorkspaceSort)
                    }
                    aria-label={t("Sort canvases", "Urutkan kanvas")}
                    className="h-10 cursor-pointer rounded-lg border border-zinc-200 bg-white pr-2.5 pl-8 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15 lg:h-9"
                  >
                    <option value="updated">{t("Recent", "Terbaru")}</option>
                    <option value="title">{t("Name A–Z", "Nama A–Z")}</option>
                    <option value="oldest">{t("Oldest", "Terlama")}</option>
                  </select>
                </div>
              </>
            )}

            {counts.owned > 0 && (
              <Button
                variant={isSelectionMode ? "primary" : "secondary"}
                size="sm"
                onClick={toggleSelectionMode}
                disabled={isCreating || isDeletingWorkspaces}
                className="h-10 shrink-0 px-3 lg:h-9"
              >
                <CheckSquare className="h-4 w-4" />
                <span>
                  {isSelectionMode
                    ? t("Done", "Selesai")
                    : t("Select", "Pilih")}
                </span>
              </Button>
            )}

            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setJoinError(null);
                setIsJoinModalOpen(true);
              }}
              disabled={isCreating || isDeletingWorkspaces}
              className="h-10 shrink-0 px-3 lg:h-9"
            >
              <Link2 className="h-4 w-4" />
              <span>{t("Join", "Gabung")}</span>
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsCreateModalOpen(true)}
              disabled={isCreating}
              className="h-10 shrink-0 px-3.5 lg:h-9"
            >
              <Plus className="h-4 w-4" />
              <span>{t("New Canvas", "Kanvas Baru")}</span>
            </Button>
          </div>
        </header>

        <main className="animate-fade-up mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 sm:px-6 lg:px-8 lg:py-8">
          {user.isGuest && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200/90 bg-zinc-50/90 px-4 py-3 text-xs text-zinc-600">
              <p className="leading-relaxed">
                <span className="font-semibold text-zinc-900">
                  {t("Demo Mode (Guest)", "Mode Demo (Guest)")}
                </span>{" "}
                {t(
                  "— we prepared 1 sample canvas ready to explore. Sign up free or continue with Google to save your study workspaces permanently.",
                  "— kami sudah menyiapkan 1 kanvas contoh siap pakai. Daftar gratis atau masuk dengan Google untuk menyimpan ruang belajar permanen.",
                )}
              </p>
              <Button
                variant="secondary"
                size="sm"
                disabled={isLeavingGuest}
                onClick={() => void handleSwitchFromGuest()}
                className="h-8 shrink-0 px-3"
              >
                {isLeavingGuest
                  ? t("Redirecting...", "Mengalihkan...")
                  : t("Sign up / Sign in", "Daftar / Masuk")}
              </Button>
            </div>
          )}

          {bannerError && (
            <div
              role="alert"
              className="mb-6 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              <span>{bannerError}</span>
              <button
                type="button"
                onClick={() => setBannerError(null)}
                className="cursor-pointer rounded p-1 hover:bg-red-100"
                aria-label={t("Dismiss error", "Tutup pesan error")}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {isSelectionMode && deletableVisibleIds.length > 0 && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200/90 bg-indigo-50/50 px-4 py-2.5 text-sm">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleToggleSelectAllVisible}
                  disabled={isDeletingWorkspaces}
                  className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-800 hover:text-indigo-700"
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded border transition-colors ${
                      allVisibleSelected
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-zinc-300 bg-white"
                    }`}
                  >
                    {allVisibleSelected && <Check className="h-3 w-3" />}
                  </span>
                  <span>
                    {allVisibleSelected
                      ? t("Deselect all", "Batalkan semua")
                      : t(
                          `Select all (${deletableVisibleIds.length})`,
                          `Pilih semua (${deletableVisibleIds.length})`,
                        )}
                  </span>
                </button>
                <span className="text-xs tabular-nums text-zinc-500">
                  {selectedWorkspaceIds.length} {t("selected", "dipilih")}
                </span>
              </div>

              <Button
                variant="danger"
                size="sm"
                disabled={
                  selectedWorkspaceIds.length === 0 || isDeletingWorkspaces
                }
                onClick={openBulkDeletePopup}
                className="h-8 px-3"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>
                  {t("Delete Selected", "Hapus Terpilih")}
                  {selectedWorkspaceIds.length > 0
                    ? ` (${selectedWorkspaceIds.length})`
                    : ""}
                </span>
              </Button>
            </div>
          )}

          {filteredWorkspaces.length === 0 ? (
            <section className="py-6 sm:py-10">
              {searchQuery.trim() ? (
                <div className="mx-auto max-w-sm py-12 text-center">
                  <p className="text-base font-semibold text-zinc-900">
                    {t("No matching canvases", "Tidak ada kanvas yang cocok")}
                  </p>
                  <p className="mt-1.5 text-sm text-zinc-500">
                    {t(
                      "Try another keyword or clear your search to see all boards.",
                      "Coba kata kunci lain atau hapus pencarian untuk melihat semua papan.",
                    )}
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setSearchQuery("")}
                    className="mt-4"
                  >
                    {t("Reset search", "Reset pencarian")}
                  </Button>
                </div>
              ) : activeFilter === "shared" ? (
                <div className="mx-auto max-w-sm py-12 text-center">
                  <p className="text-base font-semibold text-zinc-900">
                    {t("No shared canvases yet", "Belum ada kanvas bersama")}
                  </p>
                  <p className="mt-1.5 text-sm text-zinc-500">
                    {t(
                      "Paste a Share Link from your teammates to join their study board right away.",
                      "Tempel Share Link dari teman kelompokmu untuk langsung bergabung ke papan mereka.",
                    )}
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setJoinError(null);
                      setIsJoinModalOpen(true);
                    }}
                    className="mt-4"
                  >
                    <Link2 className="h-4 w-4" />
                    <span>
                      {t("Join via Share Link", "Gabung via Share Link")}
                    </span>
                  </Button>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div className="max-w-lg space-y-1.5">
                      <h2 className="text-xl font-semibold tracking-tight text-zinc-900">
                        {t(
                          "Start your first study workspace",
                          "Mulai ruang belajar pertamamu",
                        )}
                      </h2>
                      <p className="text-sm text-zinc-500">
                        {t(
                          "Pick a starter template below or click ",
                          "Pilih template awal di bawah ini atau klik ",
                        )}
                        <span className="font-medium text-zinc-700">
                          {t("New Canvas", "Kanvas Baru")}
                        </span>{" "}
                        {t(
                          "to name your board yourself.",
                          "untuk memberi judul sendiri.",
                        )}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowAllEmptyTemplates((prev) => !prev)}
                      aria-expanded={showAllEmptyTemplates}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-zinc-50 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600/25"
                    >
                      <span>
                        {showAllEmptyTemplates
                          ? t("Show fewer", "Tampilkan ringkas")
                          : t(
                              `All templates (${starterTemplates.length})`,
                              `Semua template (${starterTemplates.length})`,
                            )}
                      </span>
                      {showAllEmptyTemplates ? (
                        <ChevronUp className="h-3.5 w-3.5 text-zinc-400" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
                      )}
                    </button>
                  </div>

                  <div
                    className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${
                      showAllEmptyTemplates
                        ? "lg:grid-cols-3"
                        : "lg:grid-cols-4"
                    }`}
                  >
                    {visibleEmptyTemplates.map((template) => {
                      const isThisLoading = creatingLabel === template.id;
                      return (
                        <button
                          key={template.id}
                          type="button"
                          disabled={isCreating}
                          onClick={() =>
                            createAndOpenWorkspace(
                              template.defaultName,
                              template.id,
                              template.id,
                            )
                          }
                          className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-zinc-200/90 bg-white text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600/25 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <TemplateThumbnail templateId={template.id} />
                          <div className="flex flex-1 flex-col p-3.5">
                            <span className="text-sm font-semibold text-zinc-900 group-hover:text-indigo-700">
                              {isThisLoading
                                ? t("Creating canvas...", "Membuat kanvas...")
                                : template.title}
                            </span>
                            <span className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-500">
                              {template.description}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          ) : (
            <div className="space-y-7">
              {!isSelectionMode &&
                !searchQuery.trim() &&
                activeFilter !== "shared" && (
                  <section
                    aria-label={t(
                      "Quick-start templates",
                      "Buat cepat dari template",
                    )}
                    className="space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-xs font-medium text-zinc-500">
                        {t("Quick-start templates", "Mulai cepat dari template")}
                      </h2>
                      <div className="flex items-center gap-1.5">
                        {!showAllTemplates && (
                          <div className="hidden items-center gap-1 sm:flex">
                            <button
                              type="button"
                              disabled={!stripScrollState.canLeft}
                              onClick={() => scrollTemplateStrip(-1)}
                              aria-label={t(
                                "Scroll templates left",
                                "Geser template ke kiri",
                              )}
                              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-500 transition-colors hover:bg-zinc-50 hover:text-zinc-900 disabled:cursor-default disabled:opacity-35"
                            >
                              <ChevronLeft className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={!stripScrollState.canRight}
                              onClick={() => scrollTemplateStrip(1)}
                              aria-label={t(
                                "Scroll templates right",
                                "Geser template ke kanan",
                              )}
                              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-500 transition-colors hover:bg-zinc-50 hover:text-zinc-900 disabled:cursor-default disabled:opacity-35"
                            >
                              <ChevronRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => setShowAllTemplates((prev) => !prev)}
                          className="h-7 cursor-pointer rounded-lg px-2 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
                        >
                          {showAllTemplates
                            ? t("Collapse", "Ringkas")
                            : t(
                                `Show all (${starterTemplates.length})`,
                                `Lihat semua (${starterTemplates.length})`,
                              )}
                        </button>
                      </div>
                    </div>

                    <div className="relative">
                      <div
                        ref={templateStripRef}
                        onScroll={syncTemplateStripScroll}
                        className={
                          showAllTemplates
                            ? "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
                            : "flex items-stretch gap-3 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                        }
                      >
                        {starterTemplates.map((template) => {
                          const isThisLoading =
                            creatingLabel === `quick-${template.id}`;
                          return (
                            <button
                              key={template.id}
                              type="button"
                              disabled={isCreating}
                              title={template.title}
                              onClick={() =>
                                createAndOpenWorkspace(
                                  template.defaultName,
                                  template.id,
                                  `quick-${template.id}`,
                                )
                              }
                              className={`group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-zinc-200/90 bg-white text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600/25 disabled:cursor-not-allowed disabled:opacity-60 ${
                                showAllTemplates ? "w-full" : "w-44 shrink-0"
                              }`}
                            >
                              <TemplateThumbnail
                                templateId={template.id}
                                compact
                              />
                              <div className="px-2.5 py-2">
                                <span className="block truncate text-xs font-medium text-zinc-800 group-hover:text-indigo-700">
                                  {isThisLoading
                                    ? t("Creating...", "Membuat...")
                                    : template.title}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {!showAllTemplates && stripScrollState.canLeft && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-white via-white/75 to-transparent"
                        />
                      )}
                      {!showAllTemplates && stripScrollState.canRight && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 right-0 w-14 bg-gradient-to-l from-white via-white/80 to-transparent"
                        />
                      )}
                    </div>
                  </section>
                )}

              <section
                aria-label={t("Your canvases", "Kanvas kamu")}
                className={
                  !isSelectionMode &&
                  !searchQuery.trim() &&
                  activeFilter !== "shared"
                    ? "space-y-3 border-t border-zinc-200/70 pt-6"
                    : "space-y-3"
                }
              >
                {!isSelectionMode &&
                  !searchQuery.trim() &&
                  activeFilter !== "shared" && (
                    <h2 className="text-xs font-medium text-zinc-500">
                      {activeFilter === "owned"
                        ? t("My canvases", "Kanvas saya")
                        : t("Your canvases", "Kanvas kamu")}
                    </h2>
                  )}

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {filteredWorkspaces.map((workspace) => (
                    <WorkspaceCard
                      key={workspace.id}
                      workspace={workspace}
                      selectionMode={isSelectionMode}
                      isSelected={selectedIdSet.has(workspace.id)}
                      onToggleSelect={handleToggleSelectWorkspace}
                      onRename={handleRenameWorkspace}
                      onRequestDelete={(target) =>
                        setPendingDeleteTargets([target])
                      }
                    />
                  ))}
                </div>
              </section>
            </div>
          )}
        </main>
      </div>

      {/* Mobile & Tablet Portrait Bottom Navbar (< 1024px) */}
      <nav
        aria-label={t("Workspace navigation", "Navigasi ruang kerja")}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200/90 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xs lg:hidden"
      >
        <div className="mx-auto grid h-16 max-w-md grid-cols-3 px-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectFilter(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-1 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600/30 ${
                  isActive
                    ? "text-indigo-600"
                    : "text-zinc-500 hover:text-zinc-900"
                }`}
              >
                <span className="relative flex items-center justify-center">
                  <Icon className="h-5 w-5" />
                  {item.count > 0 && (
                    <span
                      className={`absolute -top-1.5 -right-3 rounded-full px-1 text-[10px] leading-4 font-medium tabular-nums ${
                        isActive
                          ? "bg-indigo-100 text-indigo-700"
                          : "bg-zinc-100 text-zinc-600"
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </span>
                <span className="text-[11px] font-medium">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Create Workspace Modal */}
      {isCreateModalOpen && (
        <div className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/35 p-4 backdrop-blur-[1px]">
          <div className="animate-modal-in w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-lg">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-zinc-900">
                {t("Create New Canvas", "Buat Kanvas Baru")}
              </h2>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                aria-label={t("Close modal", "Tutup modal")}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-sm text-zinc-500">
              {t(
                "Name it after your course or group project.",
                "Beri judul sesuai mata kuliah atau tugas kelompokmu.",
              )}
            </p>

            <form
              onSubmit={handleCreateFormSubmit}
              className="mt-5 space-y-4"
            >
              <Input
                id="new-workspace-title"
                label={t("Canvas title", "Judul kanvas")}
                type="text"
                autoFocus
                maxLength={100}
                value={newTitle}
                onChange={(event) => setNewTitle(event.target.value)}
                placeholder={t(
                  "e.g., Database Systems Final Project — Group 3",
                  "Contoh: Tugas Besar Basis Data — Kelompok 3",
                )}
                disabled={isCreating}
              />

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-zinc-700">
                  {t("Starter template", "Template awal")}
                </span>
                <div className="grid max-h-60 grid-cols-2 gap-2 overflow-y-auto pr-0.5 sm:grid-cols-3">
                  {starterTemplates.map((template) => {
                    const isSelected = selectedTemplate === template.id;
                    return (
                      <button
                        key={template.id}
                        type="button"
                        disabled={isCreating}
                        onClick={() => setSelectedTemplate(template.id)}
                        className={`group flex cursor-pointer flex-col overflow-hidden rounded-xl border text-left transition-colors ${
                          isSelected
                            ? "border-indigo-600 ring-1 ring-indigo-600/30"
                            : "border-zinc-200 bg-white hover:border-zinc-300"
                        }`}
                      >
                        <TemplateThumbnail templateId={template.id} compact />
                        <span
                          className={`truncate px-2 py-1.5 text-[11px] leading-tight font-medium ${
                            isSelected
                              ? "bg-indigo-50/60 text-indigo-900"
                              : "text-zinc-700"
                          }`}
                        >
                          {template.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  variant="secondary"
                  size="md"
                  disabled={isCreating}
                  onClick={() => setIsCreateModalOpen(false)}
                >
                  {t("Cancel", "Batal")}
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={isCreating}
                >
                  {creatingLabel === "modal"
                    ? t("Creating...", "Membuat...")
                    : t("Create & Open Canvas", "Buat & Buka Kanvas")}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Join Workspace Modal */}
      {isJoinModalOpen && (
        <div className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/35 p-4 backdrop-blur-[1px]">
          <div className="animate-modal-in w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-lg">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-zinc-900">
                {t("Join Team Canvas", "Gabung ke Kanvas Tim")}
              </h2>
              <button
                type="button"
                onClick={() => setIsJoinModalOpen(false)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                aria-label={t("Close join modal", "Tutup modal gabung")}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-sm text-zinc-500">
              {t(
                "Paste a Share Link or invite token shared by your teammates.",
                "Tempel Share Link atau kode token yang dibagikan teman kelompokmu.",
              )}
            </p>

            <form
              onSubmit={handleJoinFormSubmit}
              className="mt-5 space-y-4"
            >
              <Input
                id="join-workspace-link"
                label={t("Share Link or token", "Share Link atau kode token")}
                type="text"
                autoFocus
                required
                value={joinLinkInput}
                onChange={(event) => {
                  setJoinLinkInput(event.target.value);
                  if (joinError) setJoinError(null);
                }}
                placeholder={t(
                  "e.g., http://localhost:3000/join/abc123...",
                  "Contoh: http://localhost:3000/join/abc123...",
                )}
                disabled={isJoining}
              />

              {joinError && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {joinError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  variant="secondary"
                  size="md"
                  disabled={isJoining}
                  onClick={() => setIsJoinModalOpen(false)}
                >
                  {t("Cancel", "Batal")}
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={isJoining || !joinLinkInput.trim()}
                >
                  {isJoining
                    ? t("Joining...", "Bergabung...")
                    : t("Join & Open", "Gabung & Buka")}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Workspace Confirmation Popup (Single & Bulk) */}
      {pendingDeleteTargets && pendingDeleteTargets.length > 0 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-workspace-dialog-title"
          className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/35 p-4 backdrop-blur-[1px]"
        >
          <div className="animate-modal-in w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-lg">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                  <Trash2 className="h-5 w-5" />
                </span>
                <div>
                  <h2
                    id="delete-workspace-dialog-title"
                    className="text-base font-semibold text-zinc-900"
                  >
                    {pendingDeleteTargets.length === 1
                      ? t("Delete this canvas?", "Hapus kanvas ini?")
                      : t(
                          `Delete ${pendingDeleteTargets.length} selected canvases?`,
                          `Hapus ${pendingDeleteTargets.length} kanvas terpilih?`,
                        )}
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-zinc-500">
                    {pendingDeleteTargets.length === 1 ? (
                      <>
                        {t("Canvas ", "Kanvas ")}
                        <span className="font-medium text-zinc-800">
                          &ldquo;{pendingDeleteTargets[0].title}&rdquo;
                        </span>{" "}
                        {t(
                          "and all of its notes, PDF documents, and task cards will be permanently deleted.",
                          "beserta seluruh catatan, dokumen PDF, dan kartu tugas di dalamnya akan dihapus permanen.",
                        )}
                      </>
                    ) : (
                      <>
                        {t(
                          "All notes, PDF documents, and task cards inside these ",
                          "Seluruh catatan, dokumen PDF, dan kartu tugas di dalam ",
                        )}
                        <span className="font-medium text-zinc-800">
                          {pendingDeleteTargets.length}{" "}
                          {t("canvases", "kanvas")}
                        </span>{" "}
                        {t(
                          "will be permanently deleted and cannot be recovered.",
                          "tersebut akan dihapus permanen dan tidak bisa dikembalikan.",
                        )}
                      </>
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={isDeletingWorkspaces}
                onClick={() => setPendingDeleteTargets(null)}
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-50"
                aria-label={t("Close delete confirmation", "Tutup konfirmasi hapus")}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2">
              <Button
                variant="secondary"
                size="md"
                disabled={isDeletingWorkspaces}
                onClick={() => setPendingDeleteTargets(null)}
              >
                {t("Cancel", "Batal")}
              </Button>
              <Button
                variant="danger"
                size="md"
                disabled={isDeletingWorkspaces}
                onClick={() => void handleConfirmDeletePopup()}
              >
                {isDeletingWorkspaces
                  ? t("Deleting...", "Menghapus...")
                  : pendingDeleteTargets.length === 1
                    ? t("Yes, Delete Canvas", "Ya, Hapus Kanvas")
                    : t(
                        `Yes, Delete (${pendingDeleteTargets.length})`,
                        `Ya, Hapus (${pendingDeleteTargets.length})`,
                      )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
