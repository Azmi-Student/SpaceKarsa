"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { BrandMark } from "@/components/ui/BrandMark";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useI18n } from "@/lib/i18n/context";

type AuthMode = "login" | "register";

interface LoginCardProps {
  callbackUrl?: string;
  googleEnabled: boolean;
  initialMode?: AuthMode;
  initialError?: string | null;
}

interface AuthApiResponse {
  ok: boolean;
  data?: {
    redirectTo: string;
  };
  error?: {
    message?: string;
    details?: Array<{ path: string; message: string }>;
  };
}

function extractApiError(body: AuthApiResponse, fallback: string): string {
  const firstDetail = body.error?.details?.[0]?.message;
  return firstDetail ?? body.error?.message ?? fallback;
}

export function LoginCard({
  callbackUrl,
  googleEnabled,
  initialMode = "login",
  initialError = null,
}: LoginCardProps) {
  const { t } = useI18n();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [activeAction, setActiveAction] = useState<
    "credentials" | "guest" | "google" | null
  >(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);

  const isBusy = activeAction !== null;
  const isRegister = mode === "register";

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode);
    setErrorMessage(null);

    const url = new URL(window.location.href);
    url.pathname = nextMode === "register" ? "/register" : "/login";
    url.searchParams.delete("mode");
    window.history.replaceState(null, "", url.pathname + url.search);
  }

  async function submitAuthRequest(
    endpoint: string,
    payload: Record<string, unknown>,
    action: "credentials" | "guest",
    fallbackError: string,
  ) {
    setActiveAction(action);
    setErrorMessage(null);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const body = (await response.json()) as AuthApiResponse;

      if (!response.ok || !body.ok || !body.data) {
        setErrorMessage(extractApiError(body, fallbackError));
        return;
      }

      window.location.assign(body.data.redirectTo);
    } catch {
      setErrorMessage(
        t(
          "Connection error. Make sure the local server is running.",
          "Koneksi bermasalah. Pastikan server lokal berjalan.",
        ),
      );
    } finally {
      setActiveAction(null);
    }
  }

  async function handleCredentialsSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isRegister) {
      await submitAuthRequest(
        "/api/auth/register",
        { name, email, password, callbackUrl },
        "credentials",
        t(
          "Failed to create account. Please check your details.",
          "Gagal mendaftarkan akun. Periksa kembali data kamu.",
        ),
      );
      return;
    }

    await submitAuthRequest(
      "/api/auth/login",
      { email, password, callbackUrl },
      "credentials",
      t(
        "Invalid email or password.",
        "Email atau password tidak sesuai.",
      ),
    );
  }

  async function handleGuestLogin() {
    await submitAuthRequest(
      "/api/auth/guest",
      { name: name.trim() || undefined, callbackUrl },
      "guest",
      t(
        "Failed to start demo session. Please try again.",
        "Gagal memulai sesi demo. Coba lagi.",
      ),
    );
  }

  function handleGoogleLogin() {
    if (!googleEnabled || isBusy) return;
    setActiveAction("google");
    setErrorMessage(null);
    const params = new URLSearchParams();
    if (callbackUrl && callbackUrl !== "/dashboard") {
      params.set("callbackUrl", callbackUrl);
    }
    const query = params.toString();
    window.location.assign(
      query ? `/api/auth/google?${query}` : "/api/auth/google",
    );
  }

  return (
    <div className="relative min-h-dvh w-full overflow-x-hidden bg-white lg:h-dvh lg:overflow-hidden">
      <section
        aria-label={
          isRegister
            ? t("Sign up form", "Form pendaftaran")
            : t("Sign in form", "Form masuk")
        }
        className={`relative z-10 flex min-h-dvh w-full flex-col bg-white px-5 py-5 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-10 sm:py-6 lg:absolute lg:inset-y-0 lg:left-0 lg:h-dvh lg:min-h-0 lg:w-1/2 lg:overflow-y-auto lg:px-16 ${
          isRegister ? "lg:translate-x-full" : "lg:translate-x-0"
        }`}
      >
        <header className="flex shrink-0 items-center justify-between gap-2">
          <Link
            href="/"
            className="rounded-lg transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600/30 focus-visible:ring-offset-2"
          >
            <BrandMark size="sm" />
          </Link>

          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 px-3 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600/30"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{t("Home", "Beranda")}</span>
            </Link>
          </div>
        </header>

        <div className="animate-fade-up mx-auto my-auto w-full max-w-[360px] py-4">
          <div className="mb-5 space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-[26px]">
              {isRegister
                ? t("Create an account", "Buat akun baru")
                : t("Welcome back", "Selamat datang kembali")}
            </h1>
            <p className="text-sm text-zinc-500">
              {isRegister
                ? t(
                    "Sign up to save your study canvases and group tasks.",
                    "Daftar untuk menyimpan kanvas dan tugas kelompokmu.",
                  )
                : t(
                    "Sign in to continue studying on SpaceKarsa.",
                    "Masuk untuk melanjutkan ruang belajar di SpaceKarsa.",
                  )}
            </p>
          </div>

          {callbackUrl && callbackUrl !== "/dashboard" && (
            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-800">
              {t(
                "After signing in, you will be redirected to ",
                "Setelah masuk, kamu akan langsung diarahkan ke ",
              )}
              <span className="font-mono font-medium">{callbackUrl}</span>.
            </div>
          )}

          <form onSubmit={handleCredentialsSubmit} className="space-y-3">
            {isRegister && (
              <Input
                id="auth-name"
                label={t("Full name", "Nama lengkap")}
                type="text"
                required
                minLength={2}
                maxLength={50}
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Alex Morgan"
                disabled={isBusy}
              />
            )}

            <Input
              id="auth-email"
              label="Email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder={t("you@university.edu", "nama@kampus.ac.id")}
              disabled={isBusy}
            />

            <Input
              id="auth-password"
              label="Password"
              type={showPassword ? "text" : "password"}
              required
              minLength={isRegister ? 8 : 1}
              maxLength={100}
              autoComplete={isRegister ? "new-password" : "current-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={
                isRegister
                  ? t("At least 8 characters", "Minimal 8 karakter")
                  : t("Enter your password", "Masukkan password")
              }
              disabled={isBusy}
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={isBusy}
                  className="cursor-pointer rounded-md px-2 py-1 text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600/30"
                >
                  {showPassword ? t("Hide", "Tutup") : t("Show", "Lihat")}
                </button>
              }
            />

            {errorMessage && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {errorMessage}
              </p>
            )}

            <div className="pt-1">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                disabled={isBusy}
              >
                <span>
                  {activeAction === "credentials"
                    ? isRegister
                      ? t("Creating account...", "Mendaftarkan...")
                      : t("Verifying...", "Memverifikasi...")
                    : isRegister
                      ? t("Sign up", "Daftar")
                      : t("Sign in", "Masuk")}
                </span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </form>

          <div className="my-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-zinc-200" />
            <span className="text-xs text-zinc-400">{t("or", "atau")}</span>
            <div className="h-px flex-1 bg-zinc-200" />
          </div>

          <div className="space-y-2">
            <Button
              variant="secondary"
              size="lg"
              fullWidth
              onClick={handleGoogleLogin}
              disabled={!googleEnabled || isBusy}
              title={
                googleEnabled
                  ? t("Continue with Google", "Lanjutkan dengan akun Google")
                  : t(
                      "Set AUTH_GOOGLE_ID & AUTH_GOOGLE_SECRET in .env to enable",
                      "Isi AUTH_GOOGLE_ID & AUTH_GOOGLE_SECRET di .env untuk mengaktifkan",
                    )
              }
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.09A12 12 0 0 0 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.29a7.18 7.18 0 0 1 0-4.58V6.62H1.28a12 12 0 0 0 0 10.76l4-3.09Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.76c1.76 0 3.34.61 4.59 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.09C6.23 6.87 8.88 4.76 12 4.76Z"
                />
              </svg>
              <span>
                {activeAction === "google"
                  ? t("Connecting to Google...", "Menghubungkan ke Google...")
                  : t("Continue with Google", "Lanjutkan dengan Google")}
              </span>
              {!googleEnabled && (
                <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-[10px] font-medium text-zinc-500">
                  {t("Unavailable", "Belum aktif")}
                </span>
              )}
            </Button>

            <Button
              variant="secondary"
              size="md"
              fullWidth
              onClick={handleGuestLogin}
              disabled={isBusy}
              className="text-zinc-700"
            >
              {activeAction === "guest"
                ? t("Starting demo session...", "Menyiapkan sesi demo...")
                : t("Try Demo Mode (Guest)", "Coba Mode Demo (Guest)")}
            </Button>
          </div>

          <p className="mt-4 text-center text-sm text-zinc-500">
            {isRegister ? (
              <>
                {t("Already have an account?", "Sudah punya akun?")}{" "}
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  disabled={isBusy}
                  className="cursor-pointer py-1 font-semibold text-indigo-600 transition-colors hover:text-indigo-700 focus-visible:outline-none focus-visible:underline"
                >
                  {t("Sign in", "Masuk")}
                </button>
              </>
            ) : (
              <>
                {t("Don't have an account?", "Belum punya akun?")}{" "}
                <button
                  type="button"
                  onClick={() => switchMode("register")}
                  disabled={isBusy}
                  className="cursor-pointer py-1 font-semibold text-indigo-600 transition-colors hover:text-indigo-700 focus-visible:outline-none focus-visible:underline"
                >
                  {t("Sign up", "Daftar")}
                </button>
              </>
            )}
          </p>
        </div>
      </section>

      <aside
        aria-hidden="true"
        className={`relative z-20 hidden min-h-dvh overflow-hidden bg-sky-100 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] lg:absolute lg:inset-y-0 lg:left-0 lg:block lg:w-1/2 ${
          isRegister ? "lg:translate-x-0" : "lg:translate-x-full"
        }`}
      >
        <Image
          src="/images/auth-canvas-art.jpg"
          alt="SpaceKarsa Infinite AI Study Canvas illustration"
          fill
          priority
          sizes="(min-width: 1024px) 50vw, 0px"
          className="object-cover object-center"
        />
      </aside>
    </div>
  );
}
