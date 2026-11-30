import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { getAuthSecret } from "@/lib/env";

const REALTIME_TOKEN_TTL_SECONDS = 60 * 60 * 6; // 6 hours

const realtimeTokenPayloadSchema = z.object({
  workspaceId: z.string().uuid(),
  userId: z.string().uuid(),
  name: z.string().min(1).max(120),
  avatarUrl: z.string().nullable(),
  canEdit: z.boolean().default(true),
  exp: z.number().int(),
});

export type RealtimeTokenPayload = z.infer<typeof realtimeTokenPayloadSchema>;

function signPayloadEncoded(encodedPayload: string): string {
  return createHmac("sha256", getAuthSecret())
    .update(encodedPayload)
    .digest("base64url");
}

export function signRealtimeToken(
  input: Omit<RealtimeTokenPayload, "exp">,
): string {
  const payload: RealtimeTokenPayload = {
    ...input,
    exp: Math.floor(Date.now() / 1000) + REALTIME_TOKEN_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const sig = signPayloadEncoded(encoded);
  return `${encoded}.${sig}`;
}

export function verifyRealtimeToken(token: string): RealtimeTokenPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = signPayloadEncoded(encoded);
  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const rawJson: unknown = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    );
    const parsed = realtimeTokenPayloadSchema.safeParse(rawJson);
    if (!parsed.success) return null;
    if (parsed.data.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed.data;
  } catch {
    return null;
  }
}
