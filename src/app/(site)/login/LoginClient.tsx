"use client";

import { useEffect, useState, useTransition } from "react";
import Image from "next/image";
import { KeyRound, Loader2, LogIn, Send, UserPlus } from "lucide-react";
import Captcha from "@/components/Captcha";
import {
  requestOtp,
  signInCustomer,
  verifyOtpAndSetPassword,
} from "./actions";

type Mode = "in" | "up" | "reset";

export default function LoginClient({ next }: { next: string }) {
  const [mode, setMode] = useState<Mode>("in");
  // otpStep: null = collecting email/password, set = code screen.
  const [otpFor, setOtpFor] = useState<null | { email: string; password: string; purpose: "up" | "reset" }>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [pending, startTransition] = useTransition();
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
          // Already registered â€” drop them on the Log in tab with email kept.
          switchMode("in");
          setError("This email already has an account â€” log in below.");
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
              ? "Set a password â€” we verify your email with a code."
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
              placeholder="â€¢â€¢â€¢â€¢â€¢â€¢"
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
              ? "Verifyingâ€¦"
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
              â† Back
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
                placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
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
              {pending ? "One secâ€¦" : "Log in"}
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
                  placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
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
                  placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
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
              {pending ? "Sendingâ€¦" : "Send OTP"}
            </button>
          </form>
          <div className="mt-4 text-center text-sm">
            <button
              type="button"
              onClick={() => switchMode("in")}
              className="font-semibold text-sand/85 transition hover:text-gold"
            >
              â† Back to log in
            </button>
          </div>
        </>
      )}
    </div>
  );
}
