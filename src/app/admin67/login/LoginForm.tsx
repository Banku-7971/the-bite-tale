"use client";

import { useActionState, useState } from "react";
import Image from "next/image";
import { Loader2, Lock } from "lucide-react";
import Captcha from "@/components/Captcha";
import { signIn, type LoginState } from "./actions";

export default function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(
    signIn,
    { error: null, attempt: 0 }
  );
  const [captcha, setCaptcha] = useState<string | null>(null);

  return (
    <form
      action={action}
      className="w-full max-w-sm rounded-3xl border premium-card p-8"
    >
      <span className="relative mx-auto block h-16 w-16 overflow-hidden rounded-full shadow-xl shadow-gold/20 ring-2 ring-gold/60">
        <Image src="/logo.jpg" alt="The Bite Tale logo" fill sizes="64px" className="object-cover" />
      </span>
      <h1 className="font-display mt-4 text-center text-2xl font-bold">
        Kitchen Admin
      </h1>
      <p className="mt-1 text-center text-sm text-sand/85">
        Staff only. This page is rate-limited and logged.
      </p>

      <label className="mt-6 block text-xs font-bold uppercase tracking-wider text-sand/85">
        Email
        <input
          name="email"
          type="email"
          required
          maxLength={120}
          autoComplete="username"
          placeholder="you@thebitetale.in"
          className="mt-1.5 w-full rounded-xl border border-cream/15 bg-night px-4 py-3 text-sm font-normal normal-case tracking-normal outline-none transition placeholder:text-sand/60 focus:border-gold/70"
        />
      </label>
      <label className="mt-4 block text-xs font-bold uppercase tracking-wider text-sand/85">
        Password
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
          className="mt-1.5 w-full rounded-xl border border-cream/15 bg-night px-4 py-3 text-sm font-normal normal-case tracking-normal outline-none transition placeholder:text-sand/60 focus:border-gold/70"
        />
      </label>

      {/* Turnstile token travels with the form submit. */}
      <input type="hidden" name="captcha" value={captcha ?? ""} />

      <div className="mt-4">
        {/* Remounting on every failed attempt gives a fresh (single-use)
            Turnstile token. */}
        <Captcha
          key={state.attempt}
          onToken={setCaptcha}
          resetKey={0}
          action="admin_login"
        />
      </div>

      {state.error && (
        <p className="mt-4 rounded-xl border border-chili/50 bg-chili/10 px-4 py-3 text-sm text-chili">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-gold py-3.5 font-bold text-[#221809] shadow-lg shadow-gold/25 transition hover:brightness-110 disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Lock className="h-4 w-4" />
        )}
        {pending ? "Checkingâ€¦" : "Unlock dashboard"}
      </button>
    </form>
  );
}
