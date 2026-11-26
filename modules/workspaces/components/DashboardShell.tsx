"use client";

import {
  BookOpen,
  FilePlus2,
  FolderKanban,
  LayoutGrid,
  Plus,
  Search,
  Users,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, type FormEvent } from "react";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { getUserInitials } from "@/lib/format";
import type { SessionUser } from "@/modules/auth/auth.schema";
import { LogoutButton } from "@/modules/auth/components/LogoutButton";
import type { WorkspaceSummary } from "../workspaces.schema";
import { WorkspaceCard } from "./WorkspaceCard";

type WorkspaceFilter = "all" | "owned" | "shared";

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

const STARTER_TEMPLATES = [
  {
    title: "Kanvas Kosong",
    defaultName: "Untitled Canvas",
    description: "Mulai dari ruang kosong untuk coretan bebas dan sticky note.",
    icon: FilePlus2,
  },
  {
    title: "Tugas Kelompok",
    defaultName: "Diskusi Tugas Kelompok",
    description: "Susun pembagian sub-task dan bagikan Share Link ke tim.",
    icon: Users,
  },
  {
    title: "Catatan & Materi Kuliah",
    defaultName: "Catatan Kuliah",
    description: "Drop slide PDF untuk jadi referensi materi dan latihan soal.",
    icon: BookOpen,
  },
] as const;

export function DashboardShell({
  user,
  initialWorkspaces,
}: DashboardShellProps) {
  const router = useRouter();
  const [workspaces, setWorkspaces] =
    useState<WorkspaceSummary[]>(initialWorkspaces);
  const [activeFilter, setActiveFilter] = useState<WorkspaceFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [creatingLabel, setCreatingLabel] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const isCreating = creatingLabel !== null;

  const counts = useMemo(() => {
    const owned = workspaces.filter((w) => w.accessRole === "creator").length;
    const shared = workspaces.length - owned;
    return { all: workspaces.length, owned, shared };
  }, [workspaces]);

  const filteredWorkspaces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return workspaces.filter((workspace) => {
      if (activeFilter === "owned" && workspace.accessRole !== "creator") {
        return false;
      }
      if (activeFilter === "shared" && workspace.accessRole !== "collaborator") {
        return false;
      }
      if (q && !workspace.title.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [workspaces, activeFilter, searchQuery]);

  async function createAndOpenWorkspace(title: string, label: string) {
    setCreatingLabel(label);
    setBannerError(null);

    try {
      const response = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || "Untitled Canvas",
        }),
      });
      const body = (await response.json()) as WorkspaceApiResponse;

      if (!response.ok || !body.ok || !body.data?.workspace) {
        setBannerError(body.error?.message ?? "Gagal membuat kanvas baru.");
        return;
      }

      const createdWorkspace = body.data.workspace;
      setWorkspaces((prev) => [createdWorkspace, ...prev]);
      setNewTitle("");
      setIsCreateModalOpen(false);
      router.push(`/workspace/${createdWorkspace.id}`);
    } catch {
      setBannerError("Koneksi bermasalah saat membuat kanvas.");
    } finally {
      setCreatingLabel(null);
    }
  }

  async function handleCreateFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await createAndOpenWorkspace(newTitle, "modal");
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
      setBannerError(body.error?.message ?? "Gagal mengubah nama kanvas.");
      return;
    }

    const updated = body.data.workspace;
    setWorkspaces((prev) =>
      prev.map((item) => (item.id === id ? updated : item)),
    );
  }

  async function handleDeleteWorkspace(id: string) {
    setBannerError(null);
    const response = await fetch(`/api/workspaces/${id}`, {
      method: "DELETE",
    });
    const body = (await response.json()) as WorkspaceApiResponse;

    if (!response.ok || !body.ok) {
      setBannerError(body.error?.message ?? "Gagal menghapus kanvas.");
      return;
    }

    setWorkspaces((prev) => prev.filter((item) => item.id !== id));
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
      label: "Semua Kanvas",
      shortLabel: "Semua",
      count: counts.all,
      icon: LayoutGrid,
    },
    {
      id: "owned",
      label: "Kanvas Saya",
      shortLabel: "Milik Saya",
      count: counts.owned,
      icon: FolderKanban,
    },
    {
      id: "shared",
      label: "Dibagikan ke Saya",
      shortLabel: "Bersama",
      count: counts.shared,
      icon: Users,
    },
  ];

  const activeHeading =
    navItems.find((item) => item.id === activeFilter)?.label ?? "Semua Kanvas";

  return (
    <div className="flex min-h-dvh flex-1 overflow-x-hidden bg-white">
      {/* Desktop / Tablet Landscape Full Sidebar (>= 1024px) */}
      <aside className="hidden w-60 shrink-0 border-r border-zinc-200/80 bg-zinc-50/75 lg:block">
        <div className="sticky top-0 flex h-dvh flex-col justify-between p-4">
          <div className="space-y-6">
            <div className="px-1.5 pt-0.5">
              <BrandMark showSubtitle size="sm" />
            </div>

            <div className="space-y-1.5">
              <p className="px-2.5 text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                Ruang Kerja
              </p>
              <nav className="space-y-0.5" aria-label="Filter ruang kerja">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeFilter === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveFilter(item.id)}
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
          </div>

          <div className="border-t border-zinc-200/80 pt-3">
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
                    {user.isGuest ? "Mode Demo" : user.email}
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
          <BrandMark size="sm" />
          <div className="flex items-center gap-2">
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
              {filteredWorkspaces.length} papan
            </span>
          </div>

          <div className="flex w-full items-center gap-2.5 sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Cari kanvas..."
                className="h-10 w-full rounded-lg border border-zinc-200 bg-zinc-50/70 pr-3 pl-9 text-sm text-zinc-900 placeholder:text-zinc-400 transition-colors focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/15 lg:h-9"
              />
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsCreateModalOpen(true)}
              disabled={isCreating}
              className="h-10 shrink-0 px-3.5 lg:h-9"
            >
              <Plus className="h-4 w-4" />
              <span>Kanvas Baru</span>
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-24 sm:px-6 lg:px-8 lg:py-8">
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
                aria-label="Tutup pesan error"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {filteredWorkspaces.length === 0 ? (
            <section className="py-6 sm:py-10">
              {searchQuery.trim() ? (
                <div className="mx-auto max-w-sm py-12 text-center">
                  <p className="text-base font-semibold text-zinc-900">
                    Tidak ada kanvas yang cocok
                  </p>
                  <p className="mt-1.5 text-sm text-zinc-500">
                    Coba kata kunci lain atau hapus pencarian untuk melihat
                    semua papan.
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setSearchQuery("")}
                    className="mt-4"
                  >
                    Reset pencarian
                  </Button>
                </div>
              ) : activeFilter === "shared" ? (
                <div className="mx-auto max-w-sm py-12 text-center">
                  <p className="text-base font-semibold text-zinc-900">
                    Belum ada kanvas bersama
                  </p>
                  <p className="mt-1.5 text-sm text-zinc-500">
                    Buka Share Link dari teman kelompokmu untuk langsung
                    bergabung ke papan mereka.
                  </p>
                </div>
              ) : (
                <div className="space-y-8">
                  <div className="max-w-lg space-y-1.5">
                    <h2 className="text-xl font-semibold tracking-tight text-zinc-900">
                      Mulai ruang belajar pertamamu
                    </h2>
                    <p className="text-sm text-zinc-500">
                      Pilih template cepat di bawah ini atau klik{" "}
                      <span className="font-medium text-zinc-700">
                        Kanvas Baru
                      </span>{" "}
                      untuk memberi judul sendiri.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
                    {STARTER_TEMPLATES.map((template) => {
                      const Icon = template.icon;
                      const isThisLoading = creatingLabel === template.title;
                      return (
                        <button
                          key={template.title}
                          type="button"
                          disabled={isCreating}
                          onClick={() =>
                            createAndOpenWorkspace(
                              template.defaultName,
                              template.title,
                            )
                          }
                          className="group flex cursor-pointer flex-col items-start rounded-xl border border-zinc-200/90 bg-white p-5 text-left transition-colors hover:border-indigo-300 hover:bg-zinc-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600/25 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700 transition-colors group-hover:border-indigo-200 group-hover:bg-indigo-50 group-hover:text-indigo-600">
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="mt-4 text-sm font-semibold text-zinc-900">
                            {isThisLoading ? "Membuat kanvas..." : template.title}
                          </span>
                          <span className="mt-1 text-xs leading-relaxed text-zinc-500">
                            {template.description}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredWorkspaces.map((workspace) => (
                <WorkspaceCard
                  key={workspace.id}
                  workspace={workspace}
                  onRename={handleRenameWorkspace}
                  onDelete={handleDeleteWorkspace}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Mobile & Tablet Portrait Bottom Navbar (< 1024px) */}
      <nav
        aria-label="Navigasi ruang kerja"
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
                onClick={() => setActiveFilter(item.id)}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/35 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-6 shadow-lg">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-zinc-900">
                Buat Kanvas Baru
              </h2>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                aria-label="Tutup modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-sm text-zinc-500">
              Beri judul sesuai mata kuliah atau tugas kelompokmu.
            </p>

            <form
              onSubmit={handleCreateFormSubmit}
              className="mt-5 space-y-4"
            >
              <Input
                id="new-workspace-title"
                label="Judul kanvas"
                type="text"
                autoFocus
                maxLength={100}
                value={newTitle}
                onChange={(event) => setNewTitle(event.target.value)}
                placeholder="Contoh: Tugas Besar Basis Data — Kelompok 3"
                disabled={isCreating}
              />

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  variant="secondary"
                  size="md"
                  disabled={isCreating}
                  onClick={() => setIsCreateModalOpen(false)}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={isCreating}
                >
                  {creatingLabel === "modal"
                    ? "Membuat..."
                    : "Buat & Buka Kanvas"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
