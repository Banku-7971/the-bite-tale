"use client";

import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Flame, Loader2, LogIn, UserPlus } from "lucide-react";
import { signInCustomer, signUpCustomer } from "./actions";

export default function LoginClient() {
  const next = useSearchParams().get("next") ?? "/";
  const [mode, setMode] = useState<"in" | "up">("in");
  const [inState, inAction, inPending] = useActionState(signInCustomer, {
    error: null,
    info: null,
  });
  const [upState, upAction, upPending] = useActionState(signUpCustomer, {
    error: null,
    info: null,
  });

  const state = mode === "in" ? inState : upState;
  const pending = mode === "in" ? inPending : upPending;

  const inputCls =
    "mt-1.5 w-full rounded-xl border border-white/15 bg-night px-4 py-3 text-sm outline-none transition placeholder:text-sand/35 focus:border-gold/70";

  return (
    <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-card p-8 shadow-2xl">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-gold to-chili">
        <Flame className="h-6 w-6 text-night" strokeWidth={2.5} />
      </span>
      <h1 className="font-display mt-4 text-center text-2xl font-bold">
        {mode === "in" ? "Welcome back" : "Join the adda"}
      </h1>
      <p className="mt-1 text-center text-sm text-sand/60">
        Log in to review dishes and keep your thali synced.
      </p>

      <div className="mt-5 grid grid-cols-2 gap-1 rounded-full bg-night p-1">
        {(
          [
            ["in", "Sign in", LogIn],
            ["up", "Sign up", UserPlus],
          ] as const
        ).map(([m, label, Icon]) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`flex items-center justify-center gap-1.5 rounded-full py-2 text-sm font-bold transition ${
              mode === m ? "bg-gold text-night" : "text-sand/60 hover:text-cream"
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      <form action={mode === "in" ? inAction : upAction} className="mt-5">
        <input type="hidden" name="next" value={next} />
        <label className="block text-xs font-bold uppercase tracking-wider text-sand/60">
          Email
          <input
            name="email"
            type="email"
            required
            maxLength={120}
            autoComplete="email"
            placeholder="you@example.com"
            className={inputCls}
          />
        </label>
        <label className="mt-4 block text-xs font-bold uppercase tracking-wider text-sand/60">
          Password{minLengthNote(mode)}
          <input
            name="password"
            type="password"
            required
            minLength={mode === "up" ? 8 : 1}
            autoComplete={mode === "in" ? "current-password" : "new-password"}
            placeholder="••••••••"
            className={inputCls}
          />
        </label>

        {state.error && (
          <p className="mt-4 rounded-xl border border-chili/50 bg-chili/10 px-4 py-3 text-sm text-chili">
            {state.error}
          </p>
        )}
        {state.info && (
          <p className="mt-4 rounded-xl border border-lime-500/50 bg-lime-500/10 px-4 py-3 text-sm text-lime-300">
            {state.info}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-gold py-3.5 font-bold text-night shadow-lg shadow-gold/25 transition hover:bg-cream disabled:opacity-60"
        >
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          {pending ? "One sec…" : mode === "in" ? "Sign in" : "Create account"}
        </button>
      </form>
    </div>
  );
}

function minLengthNote(mode: "in" | "up") {
  return mode === "up" ? " (min 8 characters)" : "";
}
