import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { getServerEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";

const GOOGLE_AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_ENDPOINT =
  "https://openidconnect.googleapis.com/v1/userinfo";

export const GOOGLE_OAUTH_COOKIE_NAME = "spacekarsa_google_oauth";
export const GOOGLE_OAUTH_COOKIE_MAX_AGE = 60 * 10; // 10 minutes

const googleTokenResponseSchema = z.object({
  access_token: z.string().min(1),
  token_type: z.string().optional(),
});

const googleUserInfoSchema = z.object({
  sub: z.string().min(1),
  email: z.string().trim().toLowerCase().email(),
  email_verified: z.boolean().optional(),
  name: z.string().trim().min(1).max(120).optional(),
  picture: z.string().url().optional(),
});

export interface GoogleUserProfile {
  email: string;
  name: string;
  avatarUrl: string | null;
}

export function getGoogleOAuthCredentials(): {
  clientId: string;
  clientSecret: string;
} | null {
  const env = getServerEnv();
  if (!env.AUTH_GOOGLE_ID || !env.AUTH_GOOGLE_SECRET) {
    return null;
  }
  return {
    clientId: env.AUTH_GOOGLE_ID,
    clientSecret: env.AUTH_GOOGLE_SECRET,
  };
}

export function createOAuthStateAndPkce(): {
  state: string;
  codeVerifier: string;
  codeChallenge: string;
} {
  const state = randomBytes(24).toString("base64url");
  const codeVerifier = randomBytes(32).toString("base64url");
  const codeChallenge = createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");

  return { state, codeVerifier, codeChallenge };
}

export function buildGoogleAuthorizationUrl(params: {
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
}): string {
  const url = new URL(GOOGLE_AUTH_ENDPOINT);
  url.searchParams.set("client_id", params.clientId);
  url.searchParams.set("redirect_uri", params.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", params.state);
  url.searchParams.set("code_challenge", params.codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("prompt", "select_account");
  return url.toString();
}

export async function exchangeGoogleCodeForProfile(params: {
  code: string;
  codeVerifier: string;
  redirectUri: string;
}): Promise<GoogleUserProfile> {
  const credentials = getGoogleOAuthCredentials();
  if (!credentials) {
    throw new AppError(
      "Google OAuth belum dikonfigurasi.",
      503,
      "GOOGLE_OAUTH_NOT_CONFIGURED",
    );
  }

  const tokenBody = new URLSearchParams({
    code: params.code,
    client_id: credentials.clientId,
    client_secret: credentials.clientSecret,
    redirect_uri: params.redirectUri,
    grant_type: "authorization_code",
    code_verifier: params.codeVerifier,
  });

  const tokenResponse = await fetch(GOOGLE_TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: tokenBody.toString(),
    cache: "no-store",
  });

  if (!tokenResponse.ok) {
    throw new AppError(
      "Gagal menukar kode otorisasi Google.",
      502,
      "GOOGLE_TOKEN_EXCHANGE_FAILED",
    );
  }

  const parsedToken = googleTokenResponseSchema.safeParse(
    await tokenResponse.json(),
  );
  if (!parsedToken.success) {
    throw new AppError(
      "Respons token Google tidak valid.",
      502,
      "GOOGLE_TOKEN_INVALID",
    );
  }

  const userInfoResponse = await fetch(GOOGLE_USERINFO_ENDPOINT, {
    headers: {
      Authorization: `Bearer ${parsedToken.data.access_token}`,
    },
    cache: "no-store",
  });

  if (!userInfoResponse.ok) {
    throw new AppError(
      "Gagal mengambil profil akun Google.",
      502,
      "GOOGLE_USERINFO_FAILED",
    );
  }

  const parsedUser = googleUserInfoSchema.safeParse(
    await userInfoResponse.json(),
  );
  if (!parsedUser.success) {
    throw new AppError(
      "Data profil Google tidak lengkap.",
      502,
      "GOOGLE_USERINFO_INVALID",
    );
  }

  const fallbackName = parsedUser.data.email.split("@")[0] || "Mahasiswa";

  return {
    email: parsedUser.data.email,
    name: parsedUser.data.name ?? fallbackName,
    avatarUrl: parsedUser.data.picture ?? null,
  };
}
