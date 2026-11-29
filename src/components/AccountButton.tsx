"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { LogOut, PackageOpen, User } from "lucide-react";
import { signOut } from "@/app/(site)/login/actions";

export default function AccountButton() {
  const [email, setEmail] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [, startTransition] = useTransition();
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let alive = true;
    let unsubscribe: (() => void) | undefined;

    // The Supabase auth bundle is ~253 KB. Only visitors who actually have a
    // session cookie need it, so logged-out visitors never download it.
    const hasSession = document.cookie
      .split(";")
      .some((c) => c.trim().startsWith("sb-") && c.includes("-auth-token"));
    if (!hasSession) return;

    // Load it after first paint so it stays off the critical path.
    import("@/lib/supabase/client")
      .then(({ createClient }) => {
        if (!alive) return;
        const supabase = createClient();
        unsubscribe = supabase.auth.onAuthStateChange((_e, session) => {
          setEmail(session?.user?.email ?? null);
        }).data.subscription.unsubscribe;
        supabase.auth.getUser().then(({ data }) => {
          if (alive) setEmail(data.user?.email ?? null);
        });
      })
      .catch(() => {});

    return () => {
      alive = false;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (!email) {
    return (
      <Link
        href="/login"
        className="grid h-10 w-10 place-items-center rounded-full border border-cream/15 bg-cream/5 transition hover:bg-cream/10"
        aria-label="Log in"
        title="Log in to review dishes"
      >
        <User className="h-5 w-5" />
      </Link>
    );
  }

  return (
    <div className="relative" ref={wrapRef}>
      <button
        ref={buttonRef}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="grid h-10 w-10 place-items-center rounded-full bg-gold font-display text-lg font-black text-[#221809]"
        aria-label={`Account menu for ${email}`}
        title={email}
      >
        {email.charAt(0).toUpperCase()}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            role="menu"
            aria-label="Account"
            className="absolute right-0 z-50 mt-2 w-60 rounded-2xl border border-cream/10 bg-coal p-3 shadow-2xl"
          >
            <p className="truncate px-2 py-1.5 text-xs text-sand">{email}</p>
            <Link
              href="/orders"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-semibold text-cream transition hover:bg-cream/10"
            >
              <PackageOpen className="h-4 w-4" /> My orders
            </Link>
            <button
              role="menuitem"
              onClick={() => startTransition(() => signOut())}
              className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-sm font-semibold text-chili transition hover:bg-chili/10"
            >
              <LogOut className="h-4 w-4" /> Log out
            </button>
          </div>
        </>
      )}
    </div>
  );
}
