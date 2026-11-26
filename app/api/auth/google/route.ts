import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { sanitizeCallbackUrl } from "@/lib/auth-session";
import {
  buildGoogleAuthorizationUrl,
  createOAuthStateAndPkce,
  getGoogleOAuthCredentials,
  GOOGLE_OAUTH_COOKIE_MAX_AGE,
  GOOGLE_OAUTH_COOKIE_NAME,
} from "@/lib/google-oauth";

export async function GET(request: NextRequest) {
  const callbackUrl = sanitizeCallbackUrl(
    request.nextUrl.searchParams.get("callbackUrl"),
  );

  const credentials = getGoogleOAuthCredentials();
  if (!credentials) {
    const loginUrl = new URL("/login", request.nextUrl.origin);
    loginUrl.searchParams.set("error", "google_not_configured");
    if (callbackUrl !== "/dashboard") {
      loginUrl.searchParams.set("callbackUrl", callbackUrl);
    }
    return NextResponse.redirect(loginUrl);
  }

  const { state, codeVerifier, codeChallenge } = createOAuthStateAndPkce();
  const redirectUri = new URL(
    "/api/auth/google/callback",
    request.nextUrl.origin,
  ).toString();

  const cookieStore = await cookies();
  cookieStore.set(
    GOOGLE_OAUTH_COOKIE_NAME,
    JSON.stringify({ state, codeVerifier, callbackUrl }),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: GOOGLE_OAUTH_COOKIE_MAX_AGE,
    },
  );

  const authorizationUrl = buildGoogleAuthorizationUrl({
    clientId: credentials.clientId,
    redirectUri,
    state,
    codeChallenge,
  });

  return NextResponse.redirect(authorizationUrl);
}
