"use client";

import { useEffect, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Phase = "checking" | "ready" | "invalid" | "done";

export default function ResetPasswordClient() {
  const router = useRouter();
  // Parse the recovery tokens once (lazy init â€” no effect needed).
  const [params] = useState(() => {
    if (typeof window === "undefined") return null;
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const access_token = hash.get("access_token");
    const refresh_token = hash.get("refresh_token");
    if (hash.get("type") !== "recovery" || !access_token || !refresh_token)
      return null;
    return { access_token, refresh_token };
  });
  const [phase, setPhase] = useState<Phase>(params ? "checking" : "invalid");
  const [pw, setPw] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // The recovery email lands here with tokens in the URL hash (#...).
  // The hash never leaves the browser â€” we exchange it for a session locally.
  useEffect(() => {
    if (!params) return;
    let live = true;
    createClient()
      .auth.setSession(params)
      .then(({ error }) => {
        if (live) setPhase(error ? "invalid" : "ready");
      });
    return () => {
      live = false;
    };
  }, [params]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (pw.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    startTransition(async () => {
      const { error } = await createClient().auth.updateUser({ password: pw });
      if (error) {
        setError("Reset failed â€” request a fresh link and try again.");
        return;
      }
      // Clean the tokens out of the address bar, then enter.
      window.location.hash = "";
      setPhase("done");
      setTimeout(() => router.push("/admin67"), 1200);
    });
  }

  return (
    <div className="w-full max-w-sm rounded-3xl border premium-card p-8">
      <span className="relative mx-auto block h-16 w-16 overflow-hidden rounded-full shadow-xl shadow-gold/20 ring-2 ring-gold/60">
        <Image src="/logo.jpg" alt="The Bite Tale logo" fill sizes="64px" className="object-cover" />
      </span>
      <h1 className="font-display mt-4 text-center text-2xl font-bold">
        Set new password
      </h1>

      {phase === "checking" && (
        <p className="mt-4 flex items-center justify-center gap-2 text-sm text-sand/85">
          <Loader2 className="h-4 w-4 animate-spin" /> Verifying your linkâ€¦
        </p>
      )}

      {phase === "invalid" && (
        <p className="mt-4 rounded-xl border border-chili/50 bg-chili/10 px-4 py-3 text-center text-sm text-chili">
          This reset link is invalid or expired. Request a fresh one from the
          login page or Supabase dashboard.
        </p>
      )}

      {phase === "done" && (
        <p className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-lime-500/50 bg-lime-500/10 px-4 py-3 text-sm text-lime-700">
          <CheckCircle2 className="h-4 w-4" /> Password saved. Enteringâ€¦
        </p>
      )}

      {phase === "ready" && (
        <form onSubmit={submit}>
          <label className="mt-6 block text-xs font-bold uppercase tracking-wider text-sand/85">
            New password (min 8 characters)
            <input
              type="password"
              required
              minLength={8}
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              autoComplete="new-password"
              placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
              className="mt-1.5 w-full rounded-xl border border-cream/15 bg-night px-4 py-3 text-sm outline-none transition placeholder:text-sand/65 focus:border-gold/70"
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
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Lock className="h-4 w-4" />
            )}
            {pending ? "Savingâ€¦" : "Save password"}
          </button>
        </form>
      )}
    </div>
  );
}
