import { z } from "zod";
import { getServerEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";

const GEMINI_INTERACTIONS_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/interactions";
const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

interface GeminiInteractionTextBlock {
  type?: string;
  text?: string;
}

interface GeminiInteractionStep {
  type?: string;
  content?: GeminiInteractionTextBlock[];
}

interface GeminiInteractionsResponse {
  id?: string;
  status?: string;
  steps?: GeminiInteractionStep[];
  outputs?: GeminiInteractionTextBlock[];
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

function extractInteractionText(
  payload: GeminiInteractionsResponse,
): string | null {
  if (Array.isArray(payload.steps)) {
    for (let i = payload.steps.length - 1; i >= 0; i -= 1) {
      const step = payload.steps[i];
      if (step.type !== "model_output" || !Array.isArray(step.content)) {
        continue;
      }
      const textBlock = step.content.find(
        (item) => item.type === "text" && typeof item.text === "string",
      );
      if (textBlock?.text) {
        return textBlock.text;
      }
    }
  }

  if (Array.isArray(payload.outputs)) {
    const textBlock = payload.outputs.find(
      (item) => item.type === "text" && typeof item.text === "string",
    );
    if (textBlock?.text) {
      return textBlock.text;
    }
  }

  return null;
}

export async function generateStructuredJson<T>(options: {
  systemInstruction: string;
  userPrompt: string;
  responseJsonSchema: Record<string, unknown>;
  schema: z.ZodType<T>;
}): Promise<T> {
  const env = getServerEnv();
  const apiKey = env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new AppError(
      "GEMINI_API_KEY belum diisi di .env. Isi kunci API Gemini atau gunakan tab Buat Manual.",
      503,
      "AI_NOT_CONFIGURED",
    );
  }

  const model = env.GEMINI_MODEL ?? DEFAULT_GEMINI_MODEL;

  let response: Response;
  try {
    response = await fetch(GEMINI_INTERACTIONS_ENDPOINT, {
      method: "POST",
      headers: {
        "x-goog-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        system_instruction: options.systemInstruction,
        input: options.userPrompt,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: options.responseJsonSchema,
        },
        store: false,
      }),
    });
  } catch {
    throw new AppError(
      "Tidak dapat terhubung ke layanan Gemini API. Periksa koneksi internet.",
      502,
      "AI_UPSTREAM_UNREACHABLE",
    );
  }

  const payload = (await response
    .json()
    .catch(() => ({}))) as GeminiInteractionsResponse;

  if (!response.ok) {
    const upstreamMsg = payload.error?.message;
    throw new AppError(
      upstreamMsg
        ? `Gemini API gagal memproses permintaan: ${upstreamMsg}`
        : "Gemini API gagal memproses permintaan.",
      response.status === 429 ? 429 : 502,
      "AI_UPSTREAM_ERROR",
    );
  }

  const rawText = extractInteractionText(payload);

  if (!rawText) {
    throw new AppError(
      "Gemini API tidak mengembalikan hasil terstruktur.",
      502,
      "AI_EMPTY_RESPONSE",
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    throw new AppError(
      "Respons Gemini API bukan format JSON yang valid.",
      502,
      "AI_INVALID_JSON",
    );
  }

  const validated = options.schema.safeParse(parsedJson);
  if (!validated.success) {
    throw new AppError(
      "Struktur respons AI tidak sesuai skema kartu tugas.",
      502,
      "AI_SCHEMA_MISMATCH",
      validated.error.issues,
    );
  }

  return validated.data;
}
