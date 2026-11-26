import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { sanitizeCallbackUrl } from "@/lib/auth-session";
import {
  exchangeGoogleCodeForProfile,
  GOOGLE_OAUTH_COOKIE_NAME,
} from "@/lib/google-oauth";
import { loginWithGoogleProfile } from "@/modules/auth/auth.service";

const oauthStateCookieSchema = z.object({
  state: z.string().min(1),
  codeVerifier: z.string().min(1),
  callbackUrl: z.string().optional(),
});

function redirectToLoginWithError(
  origin: string,
  errorCode: string,
  callbackUrl?: string,
) {
  const loginUrl = new URL("/login", origin);
  loginUrl.searchParams.set("error", errorCode);
  const safeCallback = sanitizeCallbackUrl(callbackUrl, "");
  if (safeCallback && safeCallback !== "/dashboard") {
    loginUrl.searchParams.set("callbackUrl", safeCallback);
  }
  return NextResponse.redirect(loginUrl);
}

export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin;
  const cookieStore = await cookies();
  const rawCookie = cookieStore.get(GOOGLE_OAUTH_COOKIE_NAME)?.value;

  // Always clear the one-time OAuth state cookie immediately
  cookieStore.set(GOOGLE_OAUTH_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });

  let storedState: z.infer<typeof oauthStateCookieSchema> | null = null;
  if (rawCookie) {
    try {
      const parsed = oauthStateCookieSchema.safeParse(JSON.parse(rawCookie));
      if (parsed.success) {
        storedState = parsed.data;
      }
    } catch {
      storedState = null;
    }
  }

  const oauthError = request.nextUrl.searchParams.get("error");
  if (oauthError) {
    return redirectToLoginWithError(
      origin,
      oauthError === "access_denied" ? "google_cancelled" : "google_failed",
      storedState?.callbackUrl,
    );
  }

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");

  if (!code || !state || !storedState || state !== storedState.state) {
    return redirectToLoginWithError(
      origin,
      "google_state_mismatch",
      storedState?.callbackUrl,
    );
  }

  try {
    const redirectUri = new URL(
      "/api/auth/google/callback",
      origin,
    ).toString();
    const profile = await exchangeGoogleCodeForProfile({
      code,
      codeVerifier: storedState.codeVerifier,
      redirectUri,
    });

    const result = await loginWithGoogleProfile({
      email: profile.email,
      name: profile.name,
      avatarUrl: profile.avatarUrl,
      callbackUrl: storedState.callbackUrl,
    });

    return NextResponse.redirect(new URL(result.redirectTo, origin));
  } catch {
    return redirectToLoginWithError(
      origin,
      "google_failed",
      storedState.callbackUrl,
    );
  }
}
