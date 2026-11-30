"use client";

import {
  Check,
  Eye,
  Globe,
  Link2,
  Loader2,
  Lock,
  LogOut,
  MessageCircle,
  RefreshCw,
  UserMinus,
  UserPlus,
  X,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { getUserInitials } from "@/lib/format";
import { useI18n } from "@/lib/i18n/context";
import type {
  ShareableWorkspaceRole,
  WorkspaceMemberSummary,
  WorkspaceSummary,
} from "../workspaces.schema";

interface ShareWorkspaceModalProps {
  workspace: WorkspaceSummary;
  currentUserId: string;
  members: WorkspaceMemberSummary[];
  onlineUserIds: Set<string>;
  onClose: () => void;
  onWorkspaceChange: (nextWorkspace: WorkspaceSummary) => void;
  onMembersChange: (nextMembers: WorkspaceMemberSummary[]) => void;
  onSelfLeave: () => void;
}

interface MembersMutationResponse {
  ok: boolean;
  data?: {
    members?: WorkspaceMemberSummary[];
    invitedName?: string;
    selfRemoved?: boolean;
  };
  error?: {
    message?: string;
  };
}

interface ShareSettingsResponse {
  ok: boolean;
  data?: {
    workspace?: WorkspaceSummary;
  };
  error?: {
    message?: string;
  };
}

export function ShareWorkspaceModal({
  workspace,
  currentUserId,
  members,
  onlineUserIds,
  onClose,
  onWorkspaceChange,
  onMembersChange,
  onSelfLeave,
}: ShareWorkspaceModalProps) {
  const { t } = useI18n();
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] =
    useState<ShareableWorkspaceRole>("collaborator");
  const [isInviting, setIsInviting] = useState(false);
  const [busyMemberId, setBusyMemberId] = useState<string | null>(null);
  const [isUpdatingSettings, setIsUpdatingSettings] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    message: string;
  } | null>(null);

  const roleLabels: Record<WorkspaceMemberSummary["accessRole"], string> = {
    creator: t("Owner", "Pemilik"),
    collaborator: "Editor",
    viewer: t("View only", "Hanya Lihat"),
  };

  const isCreator = workspace.accessRole === "creator";
  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/join/${workspace.shareToken}`
      : `/join/${workspace.shareToken}`;

  async function handleInviteSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = inviteEmail.trim();
    if (!email || isInviting) return;

    setIsInviting(true);
    setFeedback(null);
    try {
      const response = await fetch(`/api/workspaces/${workspace.id}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, accessRole: inviteRole }),
      });
      const body = (await response.json()) as MembersMutationResponse;
      if (!response.ok || !body.ok || !body.data?.members) {
        setFeedback({
          tone: "error",
          message:
            body.error?.message ??
            t("Failed to invite member.", "Gagal mengundang anggota."),
        });
        return;
      }

      onMembersChange(body.data.members);
      setInviteEmail("");
      setFeedback({
        tone: "success",
        message: t(
          `${body.data.invitedName ?? email} added as ${roleLabels[inviteRole]}.`,
          `${body.data.invitedName ?? email} berhasil ditambahkan sebagai ${roleLabels[inviteRole]}.`,
        ),
      });
    } catch {
      setFeedback({
        tone: "error",
        message: t(
          "Connection error while inviting member.",
          "Koneksi bermasalah saat mengundang anggota.",
        ),
      });
    } finally {
      setIsInviting(false);
    }
  }

  async function handleChangeMemberRole(
    targetUserId: string,
    nextRole: ShareableWorkspaceRole,
  ) {
    setBusyMemberId(targetUserId);
    setFeedback(null);
    try {
      const response = await fetch(
        `/api/workspaces/${workspace.id}/members/${targetUserId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accessRole: nextRole }),
        },
      );
      const body = (await response.json()) as MembersMutationResponse;
      if (!response.ok || !body.ok || !body.data?.members) {
        setFeedback({
          tone: "error",
          message:
            body.error?.message ??
            t(
              "Failed to update member permission.",
              "Gagal mengubah izin akses anggota.",
            ),
        });
        return;
      }
      onMembersChange(body.data.members);
      setFeedback({
        tone: "success",
        message: t(
          `Permission updated to ${roleLabels[nextRole]}.`,
          `Izin akses diubah menjadi ${roleLabels[nextRole]}.`,
        ),
      });
    } catch {
      setFeedback({
        tone: "error",
        message: t(
          "Connection error while updating permission.",
          "Koneksi bermasalah saat mengubah izin akses.",
        ),
      });
    } finally {
      setBusyMemberId(null);
    }
  }

  async function handleRemoveMember(targetUserId: string) {
    setBusyMemberId(targetUserId);
    setFeedback(null);
    try {
      const response = await fetch(
        `/api/workspaces/${workspace.id}/members/${targetUserId}`,
        { method: "DELETE" },
      );
      const body = (await response.json()) as MembersMutationResponse;
      if (!response.ok || !body.ok) {
        setFeedback({
          tone: "error",
          message:
            body.error?.message ??
            t("Failed to remove member.", "Gagal mengeluarkan anggota."),
        });
        return;
      }
      if (body.data?.selfRemoved) {
        onSelfLeave();
        return;
      }
      if (body.data?.members) {
        onMembersChange(body.data.members);
        setFeedback({
          tone: "success",
          message: t("Member access revoked.", "Akses anggota berhasil dicabut."),
        });
      }
    } catch {
      setFeedback({
        tone: "error",
        message: t(
          "Connection error while revoking access.",
          "Koneksi bermasalah saat mencabut akses.",
        ),
      });
    } finally {
      setBusyMemberId(null);
    }
  }

  async function handleUpdateShareSettings(patch: {
    linkShareEnabled?: boolean;
    linkShareRole?: ShareableWorkspaceRole;
    regenerateToken?: boolean;
  }) {
    if (!isCreator) return;
    if (patch.regenerateToken) {
      setIsRegenerating(true);
    } else {
      setIsUpdatingSettings(true);
    }
    setFeedback(null);

    try {
      const response = await fetch(`/api/workspaces/${workspace.id}/share`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const body = (await response.json()) as ShareSettingsResponse;
      if (!response.ok || !body.ok || !body.data?.workspace) {
        setFeedback({
          tone: "error",
          message:
            body.error?.message ??
            t("Failed to save link settings.", "Gagal menyimpan pengaturan link."),
        });
        return;
      }

      onWorkspaceChange(body.data.workspace);
      if (patch.regenerateToken) {
        setFeedback({
          tone: "success",
          message: t(
            "New Share Link created. The previous link is now invalid.",
            "Link baru dibuat. Share Link lama otomatis tidak berlaku.",
          ),
        });
      }
    } catch {
      setFeedback({
        tone: "error",
        message: t(
          "Connection error while updating share settings.",
          "Koneksi bermasalah saat memperbarui pengaturan bagikan.",
        ),
      });
    } finally {
      setIsUpdatingSettings(false);
      setIsRegenerating(false);
    }
  }

  async function handleCopyShareLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      window.prompt(
        t("Copy collaboration Share Link:", "Salin Share Link kolaborasi:"),
        shareUrl,
      );
    }
  }

  function handleShareWhatsApp() {
    const message =
      workspace.linkShareRole === "viewer"
        ? t(
            `View "${workspace.title}" on SpaceKarsa:\n${shareUrl}`,
            `Yuk melihat kanvas "${workspace.title}" di SpaceKarsa:\n${shareUrl}`,
          )
        : t(
            `Join and collaborate on "${workspace.title}" in SpaceKarsa:\n${shareUrl}`,
            `Yuk berkolaborasi di kanvas "${workspace.title}" di SpaceKarsa:\n${shareUrl}`,
          );
    const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-workspace-title"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/35 p-4 backdrop-blur-[1px]"
    >
      <div className="animate-modal-in flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-zinc-100 px-5 py-4">
          <div className="min-w-0">
            <h2
              id="share-workspace-title"
              className="truncate text-base font-semibold text-zinc-900"
            >
              {t("Share", "Bagikan")} &ldquo;{workspace.title}&rdquo;
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              {t(
                "Invite teammates by email or manage Share Link access.",
                "Undang anggota kelompok lewat email atau atur akses Share Link.",
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("Close share dialog", "Tutup dialog bagikan")}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {isCreator && (
            <form onSubmit={handleInviteSubmit} className="space-y-2">
              <label
                htmlFor="share-invite-email"
                className="block text-xs font-medium text-zinc-700"
              >
                {t("Invite by registered email", "Undang lewat email terdaftar")}
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="share-invite-email"
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(event) => setInviteEmail(event.target.value)}
                  placeholder={t("teammate@university.edu", "teman@kampus.ac.id")}
                  disabled={isInviting}
                  className="h-10 min-w-0 flex-1 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15 disabled:opacity-60"
                />
                <div className="flex items-center gap-2">
                  <select
                    aria-label={t("Invite role", "Izin akses undangan")}
                    value={inviteRole}
                    onChange={(event) =>
                      setInviteRole(event.target.value as ShareableWorkspaceRole)
                    }
                    disabled={isInviting}
                    className="h-10 cursor-pointer rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-xs font-medium text-zinc-700 focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
                  >
                    <option value="collaborator">Editor</option>
                    <option value="viewer">{t("View only", "Hanya Lihat")}</option>
                  </select>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    disabled={isInviting || !inviteEmail.trim()}
                    className="h-10 shrink-0 px-3.5"
                  >
                    {isInviting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <UserPlus className="h-4 w-4" />
                    )}
                    <span>{t("Invite", "Undang")}</span>
                  </Button>
                </div>
              </div>
            </form>
          )}

          {feedback && (
            <div
              role={feedback.tone === "error" ? "alert" : "status"}
              className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                feedback.tone === "error"
                  ? "border-red-200 bg-red-50 text-red-700"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
              }`}
            >
              {feedback.message}
            </div>
          )}

          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-zinc-800">
                {t("People with access", "Orang dengan akses")} ({members.length})
              </h3>
            </div>

            <ul className="max-h-52 space-y-1.5 overflow-y-auto pr-0.5">
              {members.map((member) => {
                const isSelf = member.userId === currentUserId;
                const isMemberOwner = member.accessRole === "creator";
                const isOnline = onlineUserIds.has(member.userId);
                const isRowBusy = busyMemberId === member.userId;

                return (
                  <li
                    key={member.userId}
                    className="flex items-center justify-between gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-zinc-50"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="relative inline-flex shrink-0">
                        {member.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={member.avatarUrl}
                            alt={member.name}
                            referrerPolicy="no-referrer"
                            className="h-8 w-8 rounded-full object-cover ring-1 ring-zinc-200"
                          />
                        ) : (
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-900 text-xs font-semibold text-white">
                            {getUserInitials(member.name)}
                          </span>
                        )}
                        {isOnline && (
                          <span
                            title={t("Online now", "Online sekarang")}
                            className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white"
                          />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-medium text-zinc-900">
                            {member.name}
                          </span>
                          {isSelf && (
                            <span className="shrink-0 rounded bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500">
                              {t("You", "Kamu")}
                            </span>
                          )}
                        </div>
                        {member.email && (
                          <p className="truncate text-xs text-zinc-500">
                            {member.email}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {isMemberOwner ? (
                        <span className="rounded-md bg-zinc-100 px-2 py-1 text-[11px] font-medium text-zinc-600">
                          {roleLabels.creator}
                        </span>
                      ) : isCreator ? (
                        <>
                          <select
                            aria-label={t(
                              `Change role for ${member.name}`,
                              `Ubah izin ${member.name}`,
                            )}
                            value={member.accessRole}
                            disabled={isRowBusy}
                            onChange={(event) =>
                              void handleChangeMemberRole(
                                member.userId,
                                event.target.value as ShareableWorkspaceRole,
                              )
                            }
                            className="h-8 cursor-pointer rounded-lg border border-zinc-200 bg-white px-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 focus:border-indigo-600 focus:outline-none disabled:opacity-50"
                          >
                            <option value="collaborator">Editor</option>
                            <option value="viewer">
                              {t("View only", "Hanya Lihat")}
                            </option>
                          </select>
                          <button
                            type="button"
                            disabled={isRowBusy}
                            onClick={() =>
                              void handleRemoveMember(member.userId)
                            }
                            title={t(
                              `Remove ${member.name}`,
                              `Cabut akses ${member.name}`,
                            )}
                            aria-label={t(
                              `Remove ${member.name}`,
                              `Cabut akses ${member.name}`,
                            )}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                          >
                            {isRowBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <UserMinus className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </>
                      ) : (
                        <>
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${
                              member.accessRole === "viewer"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-zinc-100 text-zinc-600"
                            }`}
                          >
                            {member.accessRole === "viewer" && (
                              <Eye className="h-3 w-3" />
                            )}
                            <span>{roleLabels[member.accessRole]}</span>
                          </span>
                          {isSelf && (
                            <button
                              type="button"
                              disabled={isRowBusy}
                              onClick={() =>
                                void handleRemoveMember(member.userId)
                              }
                              title={t(
                                "Leave this canvas",
                                "Keluar dari kanvas ini",
                              )}
                              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 px-2 text-xs font-medium text-zinc-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                            >
                              <LogOut className="h-3.5 w-3.5" />
                              <span>{t("Leave", "Keluar")}</span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/75 p-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                    workspace.linkShareEnabled
                      ? "bg-indigo-50 text-indigo-600"
                      : "bg-zinc-200/80 text-zinc-600"
                  }`}
                >
                  {workspace.linkShareEnabled ? (
                    <Globe className="h-4 w-4" />
                  ) : (
                    <Lock className="h-4 w-4" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-zinc-900">
                    {t("General access", "Akses Umum")}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-500">
                    {workspace.linkShareEnabled
                      ? workspace.linkShareRole === "viewer"
                        ? t(
                            "Anyone with the link can view this canvas (View only).",
                            "Siapa saja yang memiliki link dapat melihat kanvas (Hanya Lihat).",
                          )
                        : t(
                            "Anyone with the link can join and edit this canvas.",
                            "Siapa saja yang memiliki link dapat bergabung & mengedit kanvas.",
                          )
                      : t(
                          "Only invited members can access this canvas.",
                          "Hanya anggota yang sudah diundang lewat email yang dapat mengakses.",
                        )}
                  </p>
                </div>
              </div>
            </div>

            {isCreator && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <select
                  aria-label={t(
                    "Share Link access policy",
                    "Kebijakan akses Share Link",
                  )}
                  value={workspace.linkShareEnabled ? "anyone" : "restricted"}
                  disabled={isUpdatingSettings}
                  onChange={(event) =>
                    void handleUpdateShareSettings({
                      linkShareEnabled: event.target.value === "anyone",
                    })
                  }
                  className="h-8 flex-1 cursor-pointer rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-800 focus:border-indigo-600 focus:outline-none disabled:opacity-50"
                >
                  <option value="anyone">
                    {t("Anyone with the link", "Siapa saja dengan link")}
                  </option>
                  <option value="restricted">
                    {t("Restricted (invited only)", "Dibatasi (hanya diundang)")}
                  </option>
                </select>

                {workspace.linkShareEnabled && (
                  <select
                    aria-label={t(
                      "Default role for Share Link",
                      "Peran default untuk akses Share Link",
                    )}
                    value={
                      workspace.linkShareRole === "viewer"
                        ? "viewer"
                        : "collaborator"
                    }
                    disabled={isUpdatingSettings}
                    onChange={(event) =>
                      void handleUpdateShareSettings({
                        linkShareRole: event.target
                          .value as ShareableWorkspaceRole,
                      })
                    }
                    className="h-8 cursor-pointer rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-800 focus:border-indigo-600 focus:outline-none disabled:opacity-50"
                  >
                    <option value="collaborator">Editor</option>
                    <option value="viewer">
                      {t("View only", "Hanya Lihat")}
                    </option>
                  </select>
                )}

                {workspace.linkShareEnabled && (
                  <button
                    type="button"
                    disabled={isRegenerating || isUpdatingSettings}
                    onClick={() =>
                      void handleUpdateShareSettings({ regenerateToken: true })
                    }
                    title={t(
                      "Generate a new Share Link and revoke the old one",
                      "Buat Share Link baru dan nonaktifkan link lama",
                    )}
                    className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${isRegenerating ? "animate-spin" : ""}`}
                    />
                    <span>{t("Reset Link", "Reset Link")}</span>
                  </button>
                )}
              </div>
            )}
          </section>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 bg-zinc-50/60 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={!workspace.linkShareEnabled}
              onClick={() => void handleCopyShareLink()}
              className={
                copiedLink
                  ? "h-9 border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-50"
                  : "h-9"
              }
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>{t("Link Copied", "Link Tersalin")}</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" />
                  <span>{t("Copy Link", "Salin Link")}</span>
                </>
              )}
            </Button>

            {workspace.linkShareEnabled && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleShareWhatsApp}
                title={t(
                  "Share invite via WhatsApp",
                  "Bagikan undangan ke WhatsApp",
                )}
                className="h-9"
              >
                <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                <span>WhatsApp</span>
              </Button>
            )}
          </div>

          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={onClose}
            className="h-9 px-4"
          >
            {t("Done", "Selesai")}
          </Button>
        </div>
      </div>
    </div>
  );
}
