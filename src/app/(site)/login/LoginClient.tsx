"use client";

import { useEffect, useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { Flame, Loader2, MailCheck, Send } from "lucide-react";
import { sendOtp, verifyOtp } from "./actions";

export default function LoginClient() {
  const next = useSearchParams().get("next") ?? "/";
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  function send(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await sendOtp(email);
      if (!res.ok) {
        setError(res.error ?? "Could not send code.");
        return;
      }
      setStep("code");
      setCooldown(30);
    });
  }

  function verify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await verifyOtp(email, code, next);
      if (!res.ok) setError(res.error ?? "Verification failed.");
      // On success the server redirects — no client work needed.
    });
  }

  const inputCls =
    "mt-1.5 w-full rounded-xl border border-white/15 bg-night px-4 py-3 text-sm outline-none transition placeholder:text-sand/35 focus:border-gold/70";

  return (
    <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-card p-8 shadow-2xl">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-gold to-chili">
        <Flame className="h-6 w-6 text-night" strokeWidth={2.5} />
      </span>
      <h1 className="font-display mt-4 text-center text-2xl font-bold">
        {step === "email" ? "Log in with OTP" : "Enter your code"}
      </h1>
      <p className="mt-1 text-center text-sm text-sand/60">
        {step === "email"
          ? "New here or returning — one code does it all, no passwords."
          : `6-digit code sent to ${email}`}
      </p>

      {step === "email" ? (
        <form onSubmit={send} className="mt-5">
          <label className="block text-xs font-bold uppercase tracking-wider text-sand/60">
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
          {error && (
            <p className="mt-4 rounded-xl border border-chili/50 bg-chili/10 px-4 py-3 text-sm text-chili">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={pending}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-gold py-3.5 font-bold text-night shadow-lg shadow-gold/25 transition hover:bg-cream disabled:opacity-60"
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {pending ? "Sending…" : "Send OTP"}
          </button>
        </form>
      ) : (
        <form onSubmit={verify} className="mt-5">
          <label className="block text-xs font-bold uppercase tracking-wider text-sand/60">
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
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-gold py-3.5 font-bold text-night shadow-lg shadow-gold/25 transition hover:bg-cream disabled:opacity-60"
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <MailCheck className="h-4 w-4" />}
            {pending ? "Verifying…" : "Verify & enter"}
          </button>
          <div className="mt-4 flex items-center justify-between text-sm">
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setCode("");
                setError(null);
              }}
              className="font-semibold text-sand/60 transition hover:text-cream"
            >
              ← Wrong email?
            </button>
            <button
              type="button"
              disabled={pending || cooldown > 0}
              onClick={() => send()}
              className="font-bold text-gold transition hover:underline disabled:opacity-50"
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
