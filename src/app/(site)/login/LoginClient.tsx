"use client";

import { useActionState, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Flame,
  KeyRound,
  Loader2,
  LogIn,
  UserPlus,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  sendPasswordReset,
  signInCustomer,
  signUpCustomer,
} from "./actions";

type Mode = "in" | "up" | "reset";

export default function LoginClient() {
  const params = useSearchParams();
  const next = params.get("next") ?? "/";
  const justConfirmed = params.get("confirmed") === "1";

  const [mode, setMode] = useState<Mode>("in");
  // Password-reset landing: the email link drops tokens in the URL hash.
  // Parsed once via lazy init (no effect needed).
  const [recovery, setRecovery] = useState<{
    access_token: string;
    refresh_token: string;
  } | null>(() => {
    if (typeof window === "undefined") return null;
    const hash = new URLSearchParams(window.location.hash.slice(1));
    if (
      hash.get("type") !== "recovery" ||
      !hash.get("access_token") ||
      !hash.get("refresh_token")
    )
      return null;
    return {
      access_token: hash.get("access_token")!,
      refresh_token: hash.get("refresh_token")!,
    };
  });
  const [newPw, setNewPw] = useState("");
  const [doneMsg, setDoneMsg] = useState<string | null>(
    justConfirmed ? "Email confirmed! Sign in below." : null
  );

  const [inState, inAction, inPending] = useActionState(signInCustomer, { error: null, info: null });
  const [upState, upAction, upPending] = useActionState(signUpCustomer, { error: null, info: null });
  const [rsState, rsAction, rsPending] = useActionState(sendPasswordReset, { error: null, info: null });
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function saveNewPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!recovery) return;
    setSaveMsg(null);
    if (newPw.length < 8) {
      setSaveMsg({ ok: false, text: "Password must be at least 8 characters." });
      return;
    }
    setSaving(true);
    const supabase = createClient();
    const { error: sessErr } = await supabase.auth.setSession(recovery);
    if (sessErr) {
      setSaveMsg({ ok: false, text: "Link expired — request a fresh reset link." });
      setSaving(false);
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: newPw });
    setSaving(false);
    if (error) {
      setSaveMsg({ ok: false, text: "Could not save. Request a fresh link and retry." });
      return;
    }
    window.location.hash = "";
    setRecovery(null);
    setDoneMsg("Password updated! Sign in below.");
  }

  const pending = inPending || upPending || rsPending;
  const state = mode === "in" ? inState : mode === "up" ? upState : rsState;
  const action = mode === "in" ? inAction : mode === "up" ? upAction : rsAction;

  const inputCls =
    "mt-1.5 w-full rounded-xl border border-white/15 bg-night px-4 py-3 text-sm outline-none transition placeholder:text-sand/35 focus:border-gold/70";

  return (
    <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-card p-8 shadow-2xl">
      <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-gold to-chili">
        <Flame className="h-6 w-6 text-night" strokeWidth={2.5} />
      </span>
      <h1 className="font-display mt-4 text-center text-2xl font-bold">
        {recovery ? "Set new password" : mode === "reset" ? "Reset password" : mode === "in" ? "Welcome back" : "Join the adda"}
      </h1>
      <p className="mt-1 text-center text-sm text-sand/60">
        {recovery
          ? "Choose a fresh password for your account."
          : mode === "reset"
            ? "We email you a reset link."
            : "Log in to review dishes and keep your thali synced."}
      </p>

      {recovery ? (
        <form onSubmit={saveNewPassword} className="mt-5">
          <label className="block text-xs font-bold uppercase tracking-wider text-sand/60">
            New password (min 8 characters)
            <input
              type="password"
              required
              minLength={8}
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              autoComplete="new-password"
              placeholder="••••••••"
              className={inputCls}
            />
          </label>
          {saveMsg && (
            <p className={`mt-4 rounded-xl border px-4 py-3 text-sm ${saveMsg.ok ? "border-lime-500/50 bg-lime-500/10 text-lime-300" : "border-chili/50 bg-chili/10 text-chili"}`}>
              {saveMsg.text}
            </p>
          )}
          <button
            type="submit"
            disabled={saving}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-gold py-3.5 font-bold text-night shadow-lg shadow-gold/25 transition hover:bg-cream disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
            {saving ? "Saving…" : "Save password"}
          </button>
        </form>
      ) : (
        <>
          {mode !== "reset" && (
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
          )}

          <form action={action} className="mt-5">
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
            {mode !== "reset" && (
              <label className="mt-4 block text-xs font-bold uppercase tracking-wider text-sand/60">
                Password{mode === "up" ? " (min 8 characters)" : ""}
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
            )}

            {doneMsg && (
              <p className="mt-4 flex items-center gap-2 rounded-xl border border-lime-500/50 bg-lime-500/10 px-4 py-3 text-sm text-lime-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" /> {doneMsg}
              </p>
            )}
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
              {pending
                ? "One sec…"
                : mode === "in"
                  ? "Sign in"
                  : mode === "up"
                    ? "Create account"
                    : "Send reset link"}
            </button>
          </form>

          <div className="mt-4 text-center text-sm">
            {mode === "in" ? (
              <button
                type="button"
                onClick={() => setMode("reset")}
                className="font-semibold text-sand/60 transition hover:text-gold"
              >
                Forgot password?
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setMode("in")}
                className="font-semibold text-sand/60 transition hover:text-gold"
              >
                ← Back to sign in
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
