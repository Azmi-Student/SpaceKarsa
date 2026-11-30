"use client";

import {
  ArrowUp,
  Check,
  Crosshair,
  FileText,
  GitBranch,
  ListChecks,
  Loader2,
  Paperclip,
  Pin,
  RotateCcw,
  StickyNote,
  Wand2,
  X,
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { useI18n } from "@/lib/i18n/context";
import type { AgentActionStats } from "../ai.schema";
import type { AgentChatMessage } from "../hooks/useCanvasAgent";

export interface SelectableWorkspaceDoc {
  documentId: string;
  fileName: string;
  docType: "task" | "material";
}

interface KarsaAiPanelProps {
  activeView: "canvas" | "board";
  documents: SelectableWorkspaceDoc[];
  selectedDocId: string;
  onSelectDocId: (documentId: string) => void;
  onUploadDocumentClick: () => void;
  noteCount: number;
  selectedCount: number;
  memberCount: number;
  messages: AgentChatMessage[];
  isRunningAgent: boolean;
  agentError: { code?: string; message: string } | null;
  onResetChat: () => void;
  onClose: () => void;
  onOpenManualTask: () => void;
  onSendPrompt: (input: { prompt: string; documentId?: string }) => Promise<void>;
  onFocusCreatedIds: (ids: string[]) => void;
  onPinReplyToCanvas: (messageId: string, text: string) => void;
}

function hasCanvasActions(stats?: AgentActionStats): boolean {
  if (!stats) return false;
  return (
    stats.notes > 0 ||
    stats.connectors > 0 ||
    stats.headings > 0 ||
    stats.taskCards > 0
  );
}

export function KarsaAiPanel({
  activeView,
  documents,
  selectedDocId,
  onSelectDocId,
  onUploadDocumentClick,
  noteCount,
  selectedCount,
  memberCount,
  messages,
  isRunningAgent,
  agentError,
  onResetChat,
  onClose,
  onOpenManualTask,
  onSendPrompt,
  onFocusCreatedIds,
  onPinReplyToCanvas,
}: KarsaAiPanelProps) {
  const { locale, t } = useI18n();
  const [promptInput, setPromptInput] = useState("");

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const promptRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isRunningAgent]);

  useEffect(() => {
    promptRef.current?.focus();
  }, []);

  useEffect(() => {
    const el = promptRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  }, [promptInput]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isRunningAgent) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isRunningAgent, onClose]);

  const quickPrompts = useMemo(() => {
    const suggestions: Array<{
      label: string;
      prompt: string;
      icon: typeof GitBranch;
    }> = [];

    if (activeView === "board") {
      if (noteCount > 0) {
        suggestions.push({
          label: t(
            "Build board from canvas notes",
            "Buatkan board dari catatan kanvas",
          ),
          prompt: t(
            "From the notes on this canvas, create a Kanban task board (2-4 Task Cards across To Do and In Progress) complete with actionable study checklists.",
            "Dari catatan yang ada di kanvas ini, buatkan papan tugas Kanban (2-4 Task Card di kolom To Do dan Proses) lengkap dengan checklist langkah belajarnya.",
          ),
          icon: ListChecks,
        });
      }
      if (documents.length > 0) {
        suggestions.push({
          label: t(
            "Break document into Task Cards",
            "Pecah dokumen jadi Task Card",
          ),
          prompt:
            memberCount > 1
              ? t(
                  "Extract assignments from the workspace document into Actionable Task Cards on the board with checklists and fair delegation across members.",
                  "Ekstrak tugas dari dokumen di kanvas menjadi Actionable Task Card di board lengkap dengan checklist dan pembagian ke anggota.",
                )
              : t(
                  "Extract assignments from the workspace document into Actionable Task Cards on the board with actionable step checklists.",
                  "Ekstrak tugas dari dokumen di kanvas menjadi Actionable Task Card di board lengkap dengan checklist langkah kerja.",
                ),
          icon: FileText,
        });
      }
      suggestions.push({
        label: t(
          "Create group project board",
          "Buatkan board proyek kelompok",
        ),
        prompt: t(
          "Create a Kanban board (3 Task Cards across To Do and In Progress) for managing a group project and final presentation.",
          "Buatkan papan tugas Kanban (3 Task Card di kolom To Do dan Proses) untuk pengerjaan proyek & presentasi tugas kelompok.",
        ),
        icon: ListChecks,
      });
      if (suggestions.length < 3) {
        suggestions.push({
          label: t(
            "Build exam prep study targets",
            "Buat target belajar persiapan ujian",
          ),
          prompt: t(
            "Create 3 Task Cards on the board (To Do & In Progress) for a 3-day exam prep strategy complete with study checklists.",
            "Buatkan 3 Task Card di board (To Do & Proses) untuk strategi persiapan ujian H-3 sampai H-1 lengkap dengan checklist belajar.",
          ),
          icon: ListChecks,
        });
      }
      return suggestions;
    }

    if (documents.length > 0) {
      suggestions.push({
        label: t("Mindmap from document", "Mindmap dari dokumen"),
        prompt: t(
          "Create a concept mindmap of the main ideas from the workspace document with labeled connector arrows.",
          "Buatkan mindmap peta konsep utama dari dokumen di kanvas beserta panah penghubung berlabel.",
        ),
        icon: GitBranch,
      });
      suggestions.push({
        label: t(
          "Break document into Task Cards",
          "Pecah dokumen jadi Task Card",
        ),
        prompt:
          memberCount > 1
            ? t(
                "Extract tasks from the workspace document into an Actionable Task Card with a checklist and member assignments.",
                "Ekstrak tugas dari dokumen di kanvas menjadi Actionable Task Card lengkap dengan checklist dan pembagian tugas ke anggota.",
              )
            : t(
                "Extract tasks from the workspace document into an Actionable Task Card with an actionable checklist.",
                "Ekstrak tugas dari dokumen di kanvas menjadi Actionable Task Card lengkap dengan checklist langkah kerja.",
              ),
        icon: ListChecks,
      });
    } else {
      suggestions.push({
        label: t("Generate lecture mindmap", "Buat mindmap materi kuliah"),
        prompt: t(
          "Create a concept mindmap of Database Normalization (1NF, 2NF, 3NF, and a case study example) with labeled connector arrows.",
          "Buatkan mindmap konsep Normalisasi Basis Data (1NF, 2NF, 3NF, dan contoh studi kasus) dengan panah penghubung berlabel.",
        ),
        icon: GitBranch,
      });
      suggestions.push({
        label: t("Create study plan & Task Card", "Buat rencana & Task Card"),
        prompt: t(
          "Create 1 Actionable Task Card for writing a group paper and presentation slides, deadline tomorrow at 23:59.",
          "Buatkan 1 Actionable Task Card untuk pengerjaan makalah & presentasi tugas kelompok, deadline besok jam 23.59.",
        ),
        icon: ListChecks,
      });
    }

    if (noteCount > 0) {
      suggestions.push({
        label:
          selectedCount > 0
            ? t(
                `Summarize ${selectedCount} selected items`,
                `Rangkum ${selectedCount} objek terpilih`,
              )
            : t("Summarize canvas", "Rangkum isi kanvas"),
        prompt:
          selectedCount > 0
            ? t(
                "Summarize the notes I currently selected on the canvas into 1 concise summary sticky note only (do not create any Task Cards).",
                "Rangkum catatan yang sedang saya pilih di kanvas menjadi 1 sticky note ringkasan inti saja (tanpa membuat Task Card).",
              )
            : t(
                "Summarize all notes on this canvas into structured visual sticky notes only (do not create any Task Cards).",
                "Rangkum seluruh catatan yang ada di kanvas ini menjadi ringkasan visual terstruktur dalam bentuk sticky note saja (tanpa membuat Task Card).",
              ),
        icon: StickyNote,
      });
    } else {
      suggestions.push({
        label: t(
          "Mindmap + Task Card together",
          "Mindmap + Task Card sekaligus",
        ),
        prompt: t(
          "Create a midterm study mindmap for Operating Systems plus 1 Actionable Task Card for a 3-day study schedule.",
          "Buatkan mindmap persiapan UTS Sistem Operasi sekaligus 1 Task Card jadwal belajar H-3.",
        ),
        icon: GitBranch,
      });
    }

    return suggestions;
  }, [activeView, documents.length, memberCount, noteCount, selectedCount, t]);

  async function submitAgentPrompt(rawText: string) {
    const trimmed = rawText.trim();
    if (!trimmed || isRunningAgent) return;
    setPromptInput("");
    await onSendPrompt({
      prompt: trimmed,
      ...(selectedDocId ? { documentId: selectedDocId } : {}),
    });
  }

  function handlePromptKeyDown(event: ReactKeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void submitAgentPrompt(promptInput);
    }
  }

  return (
    <aside
      role="dialog"
      aria-label="Karsa AI"
      onPointerDown={(event) => event.stopPropagation()}
      onWheel={(event) => event.stopPropagation()}
      className="animate-modal-in fixed inset-x-2 bottom-2 z-30 flex max-h-[82dvh] flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white/97 shadow-lg backdrop-blur-xs sm:absolute sm:inset-x-auto sm:top-4 sm:right-4 sm:bottom-16 sm:max-h-none sm:w-[376px]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-zinc-200/80 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <Wand2 className="h-4 w-4 shrink-0 text-indigo-600" />
          <h2 className="truncate text-sm font-semibold text-zinc-900">
            Karsa AI
          </h2>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onResetChat}
              disabled={isRunningAgent}
              title={t("Start new conversation", "Mulai percakapan baru")}
              aria-label={t("Start new conversation", "Mulai percakapan baru")}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            disabled={isRunningAgent}
            aria-label={t("Close Karsa AI panel", "Tutup panel Karsa AI")}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Context Strip (shown only when workspace has notes, docs, or active selection) */}
      {(noteCount > 0 || documents.length > 0 || selectedCount > 0) && (
        <div className="space-y-2 border-b border-zinc-100 bg-zinc-50/70 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-zinc-500 tabular-nums">
            <span>
              {t(
                `${noteCount} ${noteCount === 1 ? "note" : "notes"}`,
                `${noteCount} catatan`,
              )}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {t(
                `${documents.length} ${documents.length === 1 ? "document" : "documents"}`,
                `${documents.length} dokumen`,
              )}
            </span>
            {selectedCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-indigo-600">
                  {t(`${selectedCount} selected`, `${selectedCount} dipilih`)}
                </span>
              </>
            )}
          </div>

          {documents.length > 0 && (
            <div className="relative">
              <FileText className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <select
                aria-label={t(
                  "Focus reference document",
                  "Fokus dokumen referensi",
                )}
                value={selectedDocId}
                onChange={(event) => onSelectDocId(event.target.value)}
                disabled={isRunningAgent}
                className="h-8 w-full rounded-lg border border-zinc-200 bg-white pr-2.5 pl-8 text-xs text-zinc-700 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
              >
                <option value="">
                  {t(
                    "Read entire canvas & documents",
                    "Baca seluruh kanvas & dokumen",
                  )}
                </option>
                {documents.map((doc) => (
                  <option key={doc.documentId} value={doc.documentId}>
                    {t("Focus", "Fokus")}: {doc.fileName} (
                    {doc.docType === "task"
                      ? locale === "id"
                        ? "Soal"
                        : "Task"
                      : locale === "id"
                        ? "Materi"
                        : "Material"}
                    )
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {/* Messages Stream */}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <div className="space-y-4">
            <p className="text-xs leading-relaxed text-zinc-500">
              {activeView === "board"
                ? t(
                    "Write a prompt to generate task cards, break down assignments from documents, or build group checklists.",
                    "Tulis instruksi untuk membuat kartu tugas, memecah soal dari dokumen, atau menyusun checklist kelompok.",
                  )
                : t(
                    "Write a prompt to build mindmaps, generate task cards, summarize notes, or ask questions about your documents.",
                    "Tulis instruksi untuk membuat mindmap, kartu tugas, rangkuman catatan, atau tanya jawab dari dokumenmu.",
                  )}
            </p>

            <div className="space-y-0.5">
              <p className="px-2 pb-1 text-[11px] font-medium text-zinc-400">
                {t("Suggestions", "Saran")}
              </p>
              {quickPrompts.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    disabled={isRunningAgent}
                    onClick={() => void submitAgentPrompt(item.prompt)}
                    className="group flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 text-left text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100/90 hover:text-zinc-900 disabled:opacity-50"
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0 text-zinc-400 transition-colors group-hover:text-indigo-600" />
                    <span className="min-w-0 truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            if (msg.role === "user") {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[88%] rounded-2xl rounded-br-md bg-indigo-600 px-3.5 py-2 text-xs leading-relaxed whitespace-pre-wrap text-white">
                    {msg.text}
                  </div>
                </div>
              );
            }

            const executed = hasCanvasActions(msg.stats);
            return (
              <div key={msg.id} className="flex justify-start">
                <div className="max-w-[94%] space-y-2 rounded-2xl rounded-bl-md border border-zinc-200/90 bg-zinc-50 px-3.5 py-2.5 text-xs leading-relaxed text-zinc-800">
                  <p className="whitespace-pre-wrap">{msg.text}</p>

                  {executed && msg.stats && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {msg.stats.notes > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200/70 tabular-nums">
                          <Check className="h-3 w-3" />+{msg.stats.notes} Sticky
                        </span>
                      )}
                      {msg.stats.connectors > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200/70 tabular-nums">
                          <Check className="h-3 w-3" />+{msg.stats.connectors}{" "}
                          {t("Arrows", "Panah")}
                        </span>
                      )}
                      {msg.stats.taskCards > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 ring-1 ring-indigo-200/70 tabular-nums">
                          <Check className="h-3 w-3" />+{msg.stats.taskCards}{" "}
                          {msg.stats.taskCards === 1
                            ? "Task Card"
                            : t("Task Cards", "Task Card")}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {executed &&
                      msg.createdIds &&
                      msg.createdIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onFocusCreatedIds(msg.createdIds ?? [])
                          }
                          className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 text-[11px] font-medium text-zinc-700 transition-colors hover:border-indigo-300 hover:text-indigo-700"
                        >
                          <Crosshair className="h-3 w-3" />
                          <span>{t("View on Canvas", "Lihat di Kanvas")}</span>
                        </button>
                      )}

                    {!executed && (
                      <button
                        type="button"
                        disabled={msg.pinnedToCanvas}
                        onClick={() => onPinReplyToCanvas(msg.id, msg.text)}
                        className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 bg-white px-2 text-[11px] font-medium text-zinc-700 transition-colors hover:border-indigo-300 hover:text-indigo-700 disabled:cursor-default disabled:border-emerald-200 disabled:bg-emerald-50 disabled:text-emerald-700"
                      >
                        {msg.pinnedToCanvas ? (
                          <>
                            <Check className="h-3 w-3" />
                            <span>
                              {t("Pinned to Canvas", "Ditempel ke Kanvas")}
                            </span>
                          </>
                        ) : (
                          <>
                            <Pin className="h-3 w-3" />
                            <span>{t("Pin to Canvas", "Tempel ke Kanvas")}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}

        {isRunningAgent && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md border border-zinc-200/80 bg-zinc-50 px-3.5 py-2 text-xs text-zinc-600">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
              <span>
                {t("Building on canvas...", "Menyusun di kanvas...")}
              </span>
            </div>
          </div>
        )}

        {agentError && (
          <div
            role="alert"
            className="space-y-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700"
          >
            <p className="font-medium">{agentError.message}</p>
            <button
              type="button"
              onClick={onOpenManualTask}
              className="cursor-pointer font-semibold text-indigo-700 underline hover:text-indigo-800"
            >
              {t(
                "Create Task Card manually →",
                "Buat Task Card secara manual →",
              )}
            </button>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Prompt Composer */}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void submitAgentPrompt(promptInput);
        }}
        className="border-t border-zinc-200/80 bg-white p-3"
      >
        <div className="flex items-end gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50/70 p-1.5 transition-colors focus-within:border-indigo-600 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-600/15">
          <button
            type="button"
            onClick={onUploadDocumentClick}
            disabled={isRunningAgent}
            title={t(
              "Attach PDF / text document to canvas",
              "Lampirkan dokumen PDF / teks ke kanvas",
            )}
            aria-label={t(
              "Attach PDF or text document",
              "Lampirkan dokumen PDF atau teks",
            )}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Paperclip className="h-4 w-4" />
          </button>
          <textarea
            ref={promptRef}
            rows={1}
            maxLength={4000}
            spellCheck={false}
            value={promptInput}
            onChange={(event) => setPromptInput(event.target.value)}
            onKeyDown={handlePromptKeyDown}
            disabled={isRunningAgent}
            placeholder={
              activeView === "board"
                ? t(
                    "Ask Karsa AI... (build board, tasks)",
                    "Tanya Karsa AI... (buat board, tugas)",
                  )
                : t(
                    "Ask Karsa AI... (mindmap, task, summary)",
                    "Tanya Karsa AI... (mindmap, tugas, rangkuman)",
                  )
            }
            aria-label={t("Prompt for Karsa AI", "Perintah untuk Karsa AI")}
            className="max-h-28 min-h-[36px] flex-1 resize-none overflow-y-auto bg-transparent px-1.5 py-2 text-xs leading-5 text-zinc-900 placeholder:text-zinc-400 focus:outline-none disabled:opacity-60 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          />
          <button
            type="submit"
            disabled={isRunningAgent || !promptInput.trim()}
            aria-label={t(
              "Send prompt to Karsa AI",
              "Kirim perintah ke Karsa AI",
            )}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-indigo-600 text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400"
          >
            {isRunningAgent ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowUp className="h-4 w-4" />
            )}
          </button>
        </div>
      </form>
    </aside>
  );
}
