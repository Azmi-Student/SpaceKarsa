"use client";

import { useCallback, useState } from "react";
import { useI18n } from "@/lib/i18n/context";
import type { DocumentTypeValue } from "../documents.constants";
import type { DocumentItem } from "../documents.schema";

interface UploadApiResponse {
  ok: boolean;
  data?: {
    document: DocumentItem;
  };
  error?: {
    message?: string;
  };
}

export function useDocumentUpload(workspaceId: string) {
  const { t } = useI18n();
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => setError(null), []);

  const upload = useCallback(
    async (
      file: File,
      docType: DocumentTypeValue,
    ): Promise<DocumentItem | null> => {
      setIsUploading(true);
      setError(null);

      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("docType", docType);

        const response = await fetch(`/api/workspaces/${workspaceId}/documents`, {
          method: "POST",
          body: formData,
        });
        const body = (await response.json()) as UploadApiResponse;

        if (!response.ok || !body.ok || !body.data) {
          setError(
            body.error?.message ??
              t("Failed to upload document.", "Gagal mengunggah dokumen."),
          );
          return null;
        }

        return body.data.document;
      } catch {
        setError(
          t(
            "Connection error while uploading document.",
            "Koneksi bermasalah saat mengunggah dokumen.",
          ),
        );
        return null;
      } finally {
        setIsUploading(false);
      }
    },
    [t, workspaceId],
  );

  return { upload, isUploading, error, clearError };
}
