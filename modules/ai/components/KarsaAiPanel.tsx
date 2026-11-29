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
  Sparkles,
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
          label: "Buatkan board dari catatan kanvas",
          prompt:
            "Dari catatan yang ada di kanvas ini, buatkan papan tugas Kanban (2-4 Task Card di kolom To Do dan Proses) lengkap dengan checklist langkah belajarnya.",
          icon: ListChecks,
        });
      }
      if (documents.length > 0) {
        suggestions.push({
          label: "Pecah dokumen jadi Task Card",
          prompt:
            memberCount > 1
              ? "Ekstrak tugas dari dokumen di kanvas menjadi Actionable Task Card di board lengkap dengan checklist dan pembagian ke anggota."
              : "Ekstrak tugas dari dokumen di kanvas menjadi Actionable Task Card di board lengkap dengan checklist langkah kerja.",
          icon: FileText,
        });
      }
      suggestions.push({
        label: "Buatkan board proyek kelompok",
        prompt:
          "Buatkan papan tugas Kanban (3 Task Card di kolom To Do dan Proses) untuk pengerjaan proyek & presentasi tugas kelompok.",
        icon: Sparkles,
      });
      if (suggestions.length < 3) {
        suggestions.push({
          label: "Buat target belajar persiapan ujian",
          prompt:
            "Buatkan 3 Task Card di board (To Do & Proses) untuk strategi persiapan ujian H-3 sampai H-1 lengkap dengan checklist belajar.",
          icon: ListChecks,
        });
      }
      return suggestions;
    }

    if (documents.length > 0) {
      suggestions.push({
        label: "Mindmap dari dokumen",
        prompt:
          "Buatkan mindmap peta konsep utama dari dokumen di kanvas beserta panah penghubung berlabel.",
        icon: GitBranch,
      });
      suggestions.push({
        label: "Pecah dokumen jadi Task Card",
        prompt:
          memberCount > 1
            ? "Ekstrak tugas dari dokumen di kanvas menjadi Actionable Task Card lengkap dengan checklist dan pembagian tugas ke anggota."
            : "Ekstrak tugas dari dokumen di kanvas menjadi Actionable Task Card lengkap dengan checklist langkah kerja.",
        icon: ListChecks,
      });
    } else {
      suggestions.push({
        label: "Buat mindmap materi kuliah",
        prompt:
          "Buatkan mindmap konsep Normalisasi Basis Data (1NF, 2NF, 3NF, dan contoh studi kasus) dengan panah penghubung berlabel.",
        icon: GitBranch,
      });
      suggestions.push({
        label: "Buat rencana & Task Card",
        prompt:
          "Buatkan 1 Actionable Task Card untuk pengerjaan makalah & presentasi tugas kelompok, deadline besok jam 23.59.",
        icon: ListChecks,
      });
    }

    if (noteCount > 0) {
      suggestions.push({
        label:
          selectedCount > 0
            ? `Rangkum ${selectedCount} objek terpilih`
            : "Rangkum isi kanvas",
        prompt:
          selectedCount > 0
            ? "Rangkum catatan yang sedang saya pilih di kanvas menjadi 1 sticky note ringkasan inti dan 1 Task Card tindak lanjut."
            : "Rangkum seluruh catatan yang ada di kanvas ini menjadi ringkasan terstruktur dan buatkan Task Card langkah berikutnya.",
        icon: StickyNote,
      });
    } else {
      suggestions.push({
        label: "Mindmap + Task Card sekaligus",
        prompt:
          "Buatkan mindmap persiapan UTS Sistem Operasi sekaligus 1 Task Card jadwal belajar H-3.",
        icon: Sparkles,
      });
    }

    return suggestions;
  }, [activeView, documents.length, memberCount, noteCount, selectedCount]);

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
      aria-label="Karsa AI Agent"
      onPointerDown={(event) => event.stopPropagation()}
      onWheel={(event) => event.stopPropagation()}
      className="animate-modal-in fixed inset-x-2 bottom-2 z-30 flex max-h-[82dvh] flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white/97 shadow-lg backdrop-blur-xs sm:absolute sm:inset-x-auto sm:top-4 sm:right-4 sm:bottom-16 sm:max-h-none sm:w-[376px]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-zinc-200/80 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Wand2 className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-zinc-900">
              Karsa AI Agent
            </h2>
            <p className="truncate text-[11px] text-zinc-500">
              {activeView === "board"
                ? "Perintah langsung mengisi papan tugas & kanvas"
                : "Perintah langsung dieksekusi ke kanvas"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onResetChat}
              disabled={isRunningAgent}
              title="Mulai percakapan baru"
              aria-label="Mulai percakapan baru"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            disabled={isRunningAgent}
            aria-label="Tutup panel Karsa AI"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Live Context Strip + Optional Document Pin */}
      <div className="space-y-2 border-b border-zinc-100 bg-zinc-50/70 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-zinc-500 tabular-nums">
          <span className="font-medium text-zinc-700">Konteks aktif:</span>
          <span>{noteCount} catatan</span>
          <span aria-hidden="true">·</span>
          <span>{documents.length} dokumen</span>
          {selectedCount > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-indigo-600">
                {selectedCount} dipilih
              </span>
            </>
          )}
        </div>

        {documents.length > 0 && (
          <div className="relative">
            <FileText className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <select
              aria-label="Fokus dokumen referensi"
              value={selectedDocId}
              onChange={(event) => onSelectDocId(event.target.value)}
              disabled={isRunningAgent}
              className="h-8 w-full rounded-lg border border-zinc-200 bg-white pr-2.5 pl-8 text-xs text-zinc-700 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
            >
              <option value="">Otomatis baca isi kanvas & dokumen</option>
              {documents.map((doc) => (
                <option key={doc.documentId} value={doc.documentId}>
                  Fokus: {doc.fileName} (
                  {doc.docType === "task" ? "Soal" : "Materi"})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Messages Stream */}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3.5">
        {messages.length === 0 ? (
          <div className="space-y-3 pt-1">
            <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/80 p-3 text-xs leading-relaxed text-zinc-600">
              Minta Karsa AI membangun{" "}
              <span className="font-medium text-zinc-900">
                mindmap berpanah
              </span>
              , memecah soal menjadi{" "}
              <span className="font-medium text-zinc-900">Task Card</span>,
              merangkum isi papan, atau menjawab pertanyaan dari dokumenmu.
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-medium text-zinc-500">
                Coba aksi cepat
              </p>
              {quickPrompts.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    disabled={isRunningAgent}
                    onClick={() => void submitAgentPrompt(item.prompt)}
                    className="group flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-left text-xs font-medium text-zinc-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/40 hover:text-zinc-900 disabled:opacity-50"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500 transition-colors group-hover:bg-indigo-100 group-hover:text-indigo-600">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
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
                          Panah
                        </span>
                      )}
                      {msg.stats.taskCards > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 ring-1 ring-indigo-200/70 tabular-nums">
                          <Check className="h-3 w-3" />+{msg.stats.taskCards}{" "}
                          Task Card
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
                          <span>Lihat di Kanvas</span>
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
                            <span>Ditempel ke Kanvas</span>
                          </>
                        ) : (
                          <>
                            <Pin className="h-3 w-3" />
                            <span>Tempel ke Kanvas</span>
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
              <span>Agent sedang menyusun aksi di kanvas...</span>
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
              Buat Task Card secara manual →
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
            title="Lampirkan dokumen PDF / teks ke kanvas"
            aria-label="Lampirkan dokumen PDF atau teks"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Paperclip className="h-4 w-4" />
          </button>
          <textarea
            ref={promptRef}
            rows={2}
            maxLength={4000}
            spellCheck={false}
            value={promptInput}
            onChange={(event) => setPromptInput(event.target.value)}
            onKeyDown={handlePromptKeyDown}
            disabled={isRunningAgent}
            placeholder={
              activeView === "board"
                ? "Perintahkan Agent... (misal: buatin board tugas, pecah catatan jadi checklist)"
                : "Perintahkan Agent... (misal: buat mindmap, pecah soal, rangkum kanvas)"
            }
            aria-label="Perintah untuk Karsa AI Agent"
            className="max-h-28 min-h-[44px] flex-1 resize-none bg-transparent px-1.5 py-1 text-xs leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isRunningAgent || !promptInput.trim()}
            aria-label="Kirim perintah ke Karsa AI Agent"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-indigo-600 text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400"
          >
            {isRunningAgent ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowUp className="h-4 w-4" />
            )}
          </button>
        </div>
        <p className="mt-1.5 px-1 text-[10px] text-zinc-400">
          Tekan <span className="font-medium text-zinc-500">Enter</span> untuk
          eksekusi ·{" "}
          <span className="font-medium text-zinc-500">Shift+Enter</span> baris
          baru
        </p>
      </form>
    </aside>
  );
}
