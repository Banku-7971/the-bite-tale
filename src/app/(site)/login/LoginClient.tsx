"use client";

import { useEffect, useState, useTransition } from "react";
import Image from "next/image";
import { KeyRound, Loader2, LogIn, Send, UserPlus } from "lucide-react";
import Captcha from "@/components/Captcha";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import {
  requestOtp,
  signInCustomer,
  verifyOtpAndSetPassword,
} from "./actions";

type Mode = "in" | "up" | "reset";

const ERROR_TEXT: Record<string, string> = {
  google_denied: "Google sign in was cancelled. You can still log in with email.",
  google_failed: "Google sign in did not complete. Please try again.",
  missing_code: "Google sign in did not complete. Please try again.",
};

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.45a5.5 5.5 0 0 1-2.39 3.61v3h3.86c2.26-2.09 3.58-5.17 3.58-8.8Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.08 7.94-2.91l-3.87-3a7.2 7.2 0 0 1-10.71-3.78h-4v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.36 14.31a7.1 7.1 0 0 1 0-4.62V6.6h-4a12 12 0 0 0 0 10.8l4-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.36 6.6l4 3.09A7.15 7.15 0 0 1 12 4.75Z"
      />
    </svg>
  );
}

export default function LoginClient({
  next,
  initialError,
}: {
  next: string;
  initialError?: string;
}) {
  const [mode, setMode] = useState<Mode>("in");
  const [otpFor, setOtpFor] = useState<null | { email: string; password: string; purpose: "up" | "reset" }>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(
    initialError ? (ERROR_TEXT[initialError] ?? "Something went wrong.") : null
  );
  const [cooldown, setCooldown] = useState(0);
  const [pending, startTransition] = useTransition();
  const [googlePending, setGooglePending] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaKey, setCaptchaKey] = useState(0);
  const resetCaptcha = () => {
    setCaptchaToken(null);
    setCaptchaKey((k) => k + 1);
  };

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  function switchMode(m: Mode) {
    setMode(m);
    setOtpFor(null);
    setCode("");
    setError(null);
    setCaptchaToken(null);
    setCaptchaKey((k) => k + 1);
  }

  async function signInWithGoogle() {
    setError(null);
    setGooglePending(true);
    try {
      document.cookie = `tbt_next=${encodeURIComponent(next)}; path=/; max-age=600; samesite=lax`;
      const supabase = createBrowserSupabase();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (oauthError) {
        setError("Could not start Google sign in. Try again.");
        setGooglePending(false);
      }
    } catch {
      setError("Could not start Google sign in. Try again.");
      setGooglePending(false);
    }
  }

  const googleButton = (
    <>
      <button
        type="button"
        onClick={signInWithGoogle}
        disabled={googlePending || pending}
        className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-full border border-cream/20 bg-white px-6 py-3.5 text-sm font-bold text-[#221809] transition hover:border-gold/60 hover:bg-[#fffdf8] disabled:opacity-60"
      >
        {googlePending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <GoogleMark />
        )}
        {googlePending ? "Opening Google…" : "Continue with Google"}
      </button>
      <div className="my-5 flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.18em] text-sand/70">
        <span className="h-px flex-1 bg-cream/15" />
        or use email
        <span className="h-px flex-1 bg-cream/15" />
      </div>
    </>
  );

  function signIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!captchaToken) {
      setError("Please tick the captcha box first.");
      return;
    }
    startTransition(async () => {
      const res = await signInCustomer(email, password, next, captchaToken);
      if (!res.ok) {
        setError(res.error ?? "Log in failed.");
        resetCaptcha();
      }
    });
  }

  function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    if (otpFor?.purpose === "up" && password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (!captchaToken) {
      setError("Please tick the captcha box first.");
      return;
    }
    const purpose: "up" | "reset" =
      otpFor?.purpose ?? (mode === "reset" ? "reset" : "up");
    const pw = otpFor?.password ?? password;
    startTransition(async () => {
      const res = await requestOtp(email, purpose as "up" | "reset", captchaToken);
      if (!res.ok) {
        if (res.exists) {
          switchMode("in");
          setError("This email already has an account — log in below.");
          resetCaptcha();
          return;
        }
        setError(res.error ?? "Could not send code.");
        resetCaptcha();
        return;
      }
      setOtpFor({ email, password: pw, purpose });
      setCooldown(30);
    });
  }

  function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!otpFor) return;
    setError(null);
    startTransition(async () => {
      const res = await verifyOtpAndSetPassword(
        otpFor.email,
        otpFor.password,
        code,
        next
      );
      if (!res.ok) setError(res.error ?? "Verification failed.");
    });
  }

  const inputCls =
    "mt-1.5 w-full rounded-xl border border-cream/15 bg-night px-4 py-3 text-sm outline-none transition placeholder:text-sand/65 focus:border-gold/70";

  return (
    <div className="w-full max-w-sm rounded-3xl border premium-card p-8">
      <span className="relative mx-auto block h-16 w-16 overflow-hidden rounded-full shadow-xl shadow-gold/20 ring-2 ring-gold/60">
        <Image src="/logo.jpg" alt="The Bite Tale logo" fill sizes="64px" className="object-cover" />
      </span>
      <h1 className="font-display mt-4 text-center text-2xl font-bold">
        {otpFor
          ? "Enter your code"
          : mode === "in"
            ? "Welcome back"
            : mode === "up"
              ? "Join the adda"
              : "Reset password"}
      </h1>
      <p className="mt-1 text-center text-sm text-sand/85">
        {otpFor
          ? otpFor.purpose === "reset"
            ? `If that address has an account, we've sent a 6-digit code to ${otpFor.email}`
            : `6-digit code sent to ${otpFor.email}`
          : mode === "in"
            ? "Log in with your email and password."
            : mode === "up"
              ? "Set a password — we verify your email with a code."
              : "We verify it is you with a code, then you set a new password."}
      </p>

      {otpFor ? (
        <form onSubmit={verify} className="mt-5">
          <label className="block text-xs font-bold uppercase tracking-wider text-sand/85">
            6-digit code
            <input
              inputMode="numeric"
              required
              maxLength={6}
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="••••••"
              className={`${inputCls} text-center text-2xl font-black tracking-[0.4em]`}
            />
          </label>
          {error && (
            <p className="mt-4 rounded-xl border border-chili/50 bg-chili/10 px-4 py-3 text-sm text-chili">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={pending}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-gold py-3.5 font-bold text-[#221809] shadow-lg shadow-gold/25 transition hover:brightness-110 disabled:opacity-60"
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            {pending
              ? "Verifying…"
              : otpFor.purpose === "up"
                ? "Verify & create account"
                : "Verify & set password"}
          </button>
          <div className="mt-4 flex items-center justify-between text-sm">
            <button
              type="button"
              onClick={() => {
                setOtpFor(null);
                setCode("");
                setError(null);
              }}
              className="font-semibold text-sand/85 transition hover:text-cream"
            >
              ← Back
            </button>
            <button
              type="button"
              disabled={pending || cooldown > 0}
              onClick={() => sendCode()}
              className="font-bold text-gold transition hover:underline disabled:opacity-50"
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </button>
          </div>
        </form>
      ) : mode === "in" ? (
        <>
          {googleButton}
          <form onSubmit={signIn} className="mt-5">
            <label className="block text-xs font-bold uppercase tracking-wider text-sand/85">
              Email
              <input
                type="email"
                required
                maxLength={120}
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={inputCls}
              />
            </label>
            <label className="mt-4 block text-xs font-bold uppercase tracking-wider text-sand/85">
              Password
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={inputCls}
              />
            </label>
            {error && (
              <p className="mt-4 rounded-xl border border-chili/50 bg-chili/10 px-4 py-3 text-sm text-chili">
                {error}
              </p>
            )}
            <div className="mt-4">
              <Captcha
                onToken={setCaptchaToken}
                resetKey={captchaKey}
                action="login"
              />
            </div>
            <button
              type="submit"
              disabled={pending}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-gold py-3.5 font-bold text-[#221809] shadow-lg shadow-gold/25 transition hover:brightness-110 disabled:opacity-60"
            >
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
              {pending ? "One sec…" : "Log in"}
            </button>
          </form>
          <div className="mt-4 flex items-center justify-between text-sm">
            <button
              type="button"
              onClick={() => switchMode("up")}
              className="font-semibold text-sand/85 transition hover:text-gold"
            >
              New here? Sign up
            </button>
            <button
              type="button"
              onClick={() => switchMode("reset")}
              className="font-semibold text-sand/85 transition hover:text-gold"
            >
              Forgot password?
            </button>
          </div>
        </>
      ) : (
        <>
          {mode === "up" ? googleButton : null}
          <form onSubmit={sendCode} className="mt-5">
            <label className="block text-xs font-bold uppercase tracking-wider text-sand/85">
              Email
              <input
                type="email"
                required
                maxLength={120}
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={inputCls}
              />
            </label>
            {mode === "up" && (
              <label className="mt-4 block text-xs font-bold uppercase tracking-wider text-sand/85">
                Choose a password (min 8 characters)
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={inputCls}
                />
              </label>
            )}
            {mode === "reset" && (
              <label className="mt-4 block text-xs font-bold uppercase tracking-wider text-sand/85">
                New password (min 8 characters)
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={inputCls}
                />
              </label>
            )}
            {error && (
              <p className="mt-4 rounded-xl border border-chili/50 bg-chili/10 px-4 py-3 text-sm text-chili">
                {error}
              </p>
            )}
            <div className="mt-4">
              <Captcha
                onToken={setCaptchaToken}
                resetKey={captchaKey}
                action="login"
              />
            </div>
            <button
              type="submit"
              disabled={pending}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-gold py-3.5 font-bold text-[#221809] shadow-lg shadow-gold/25 transition hover:brightness-110 disabled:opacity-60"
            >
              {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === "up" ? <UserPlus className="h-4 w-4" /> : <Send className="h-4 w-4" />}
              {pending ? "Sending…" : "Send OTP"}
            </button>
          </form>
          <div className="mt-4 text-center text-sm">
            <button
              type="button"
              onClick={() => switchMode("in")}
              className="font-semibold text-sand/85 transition hover:text-gold"
            >
              ← Back to log in
            </button>
          </div>
        </>
      )}
    </div>
  );
}
