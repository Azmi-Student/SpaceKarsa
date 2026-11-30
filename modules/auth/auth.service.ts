import { redirect } from "next/navigation";
import {
  clearSessionCookie,
  getSessionTokenFromCookies,
  sanitizeCallbackUrl,
  setSessionCookie,
  signSessionToken,
  verifySessionToken,
} from "@/lib/auth-session";
import { getServerEnv } from "@/lib/env";
import { ConflictError, UnauthorizedError } from "@/lib/errors";
import { hashPassword, verifyPassword } from "@/lib/password";
import { createGuestDemoWorkspace } from "@/modules/workspaces/workspaces.service";
import {
  createEmailUser,
  createGuestUser,
  findUserAuthByEmail,
  findUserById,
  upsertGoogleUser,
} from "./auth.repository";
import type {
  GuestLoginInput,
  LoginInput,
  RegisterInput,
  SessionUser,
} from "./auth.schema";

function generateGuestDisplayName(): string {
  const randomCode = Math.floor(1000 + Math.random() * 9000);
  return `Guest Student #${randomCode}`;
}

async function establishUserSession(
  user: SessionUser,
  callbackUrl?: string,
): Promise<{ user: SessionUser; redirectTo: string }> {
  const token = await signSessionToken({
    userId: user.id,
    isGuest: user.isGuest,
  });

  await setSessionCookie(token);

  return {
    user,
    redirectTo: sanitizeCallbackUrl(callbackUrl),
  };
}

export async function registerWithEmail(input: RegisterInput) {
  const existing = await findUserAuthByEmail(input.email);
  if (existing) {
    throw new ConflictError("Email sudah terdaftar. Silakan masuk.");
  }

  const passwordHash = await hashPassword(input.password);
  const user = await createEmailUser({
    name: input.name,
    email: input.email,
    passwordHash,
  });

  return establishUserSession(user, input.callbackUrl);
}

export async function loginWithEmail(input: LoginInput) {
  const record = await findUserAuthByEmail(input.email);
  if (!record?.passwordHash) {
    throw new UnauthorizedError("Email atau password salah.");
  }

  const isPasswordValid = await verifyPassword(
    input.password,
    record.passwordHash,
  );
  if (!isPasswordValid) {
    throw new UnauthorizedError("Email atau password salah.");
  }

  const user: SessionUser = {
    id: record.id,
    email: record.email,
    name: record.name,
    avatarUrl: record.avatarUrl,
    isGuest: record.isGuest,
  };

  return establishUserSession(user, input.callbackUrl);
}

export async function loginAsGuest(
  input: GuestLoginInput,
  locale: "en" | "id" = "en",
) {
  const displayName = input.name ?? generateGuestDisplayName();
  const user = await createGuestUser(displayName);

  const safeCallback = sanitizeCallbackUrl(input.callbackUrl);
  if (!safeCallback.startsWith("/join/")) {
    await createGuestDemoWorkspace(user.id, user.name, locale);
  }

  return establishUserSession(user, input.callbackUrl);
}

export async function loginWithGoogleProfile(input: {
  email: string;
  name: string;
  avatarUrl: string | null;
  callbackUrl?: string;
}) {
  const user = await upsertGoogleUser({
    email: input.email,
    name: input.name,
    avatarUrl: input.avatarUrl,
  });
  return establishUserSession(user, input.callbackUrl);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const token = await getSessionTokenFromCookies();
  if (!token) {
    return null;
  }

  const payload = await verifySessionToken(token);
  if (!payload) {
    return null;
  }

  return findUserById(payload.userId);
}

export async function requireApiUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new UnauthorizedError();
  }
  return user;
}

export async function requirePageUser(
  callbackUrl?: string,
): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    const safeNext = sanitizeCallbackUrl(callbackUrl, "");
    const loginPath = safeNext
      ? `/login?callbackUrl=${encodeURIComponent(safeNext)}`
      : "/login";
    redirect(loginPath);
  }
  return user;
}

export async function logoutCurrentUser(): Promise<void> {
  await clearSessionCookie();
}

export function isGoogleOAuthConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET);
}
