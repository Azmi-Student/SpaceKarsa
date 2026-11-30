"use client";

import { FileText, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/context";
import {
  DOCUMENT_TYPES,
  getDocumentTypeLabel,
  type DocumentTypeValue,
} from "../documents.constants";

interface DocumentUploadDialogProps {
  file: File;
  isUploading: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: (docType: DocumentTypeValue) => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function DocumentUploadDialog({
  file,
  isUploading,
  error,
  onCancel,
  onConfirm,
}: DocumentUploadDialogProps) {
  const { locale, t } = useI18n();
  const [docType, setDocType] = useState<DocumentTypeValue>("material");

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isUploading) {
        onCancel();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isUploading, onCancel]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-dialog-title"
      onPointerDown={(event) => event.stopPropagation()}
      className="animate-backdrop-in fixed inset-0 z-50 flex items-end justify-center bg-zinc-900/35 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
    >
      <div className="animate-modal-in w-full max-w-md rounded-t-2xl border border-zinc-200 bg-white p-5 shadow-lg sm:rounded-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="upload-dialog-title"
              className="text-base font-semibold text-zinc-900"
            >
              {t("Upload to canvas", "Unggah ke kanvas")}
            </h2>
            <div className="mt-2 flex items-center gap-2.5 text-sm">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-600">
                <FileText className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-medium text-zinc-800">{file.name}</p>
                <p className="text-xs tabular-nums text-zinc-500">
                  {formatFileSize(file.size)}
                </p>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isUploading}
            aria-label={t("Close dialog", "Tutup dialog")}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <fieldset className="mt-5 space-y-2" disabled={isUploading}>
          <legend className="text-xs font-medium text-zinc-700">
            {t("Document category", "Dokumen ini adalah")}
          </legend>
          {DOCUMENT_TYPES.map((type) => {
            const option = getDocumentTypeLabel(type, locale);
            const isSelected = docType === type;
            return (
              <label
                key={type}
                className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 transition-colors ${
                  isSelected
                    ? "border-indigo-600 bg-indigo-50/40"
                    : "border-zinc-200 hover:border-zinc-300"
                }`}
              >
                <input
                  type="radio"
                  name="doc-type"
                  value={type}
                  checked={isSelected}
                  onChange={() => setDocType(type)}
                  className="mt-0.5 h-4 w-4 accent-indigo-600"
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-zinc-900">
                    {option.label}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-zinc-500">
                    {option.description}
                  </span>
                </span>
              </label>
            );
          })}
        </fieldset>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
          >
            {error}
          </p>
        )}

        <div className="mt-5 flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={onCancel} disabled={isUploading}>
            {t("Cancel", "Batal")}
          </Button>
          <Button
            variant="primary"
            onClick={() => onConfirm(docType)}
            disabled={isUploading}
          >
            {isUploading
              ? t("Extracting text...", "Mengekstrak teks...")
              : t("Upload", "Unggah")}
          </Button>
        </div>
      </div>
    </div>
  );
}
