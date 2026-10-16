"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { verifyCaptcha } from "@/lib/captcha";

export type OtpResult = { ok: boolean; error?: string };

function safeNext(next: string): string {
  return next.startsWith("/") && !next.startsWith("//") ? next.slice(0, 200) : "/";
}

function validEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function cleanEmail(email: string) {
  return email.trim().toLowerCase().slice(0, 120);
}

async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim().slice(0, 60) ?? "unknown";
}

// Best-effort per-instance throttles (Supabase Auth also rate-limits).
const ipHits = new Map<string, number[]>();
const emailHits = new Map<string, number[]>();
function throttled(key: string, store: Map<string, number[]>, max: number, windowMs: number): boolean {
  const now = Date.now();
  const hits = (store.get(key) ?? []).filter((t) => now - t < windowMs);
  hits.push(now);
  if (store.size > 5000) store.clear();
  store.set(key, hits);
  return hits.length > max;
}

// Plain password sign-in (account must already exist + be confirmed).
export async function signInCustomer(
  email: string,
  password: string,
  next: string,
  captcha: string | null
): Promise<OtpResult & { done?: boolean }> {
  const clean = cleanEmail(email);
  if (!validEmail(clean) || password.length < 1)
    return { ok: false, error: "Invalid email or password." };

  const ip = await clientIp();
  if (!(await verifyCaptcha(captcha, ip)))
    return { ok: false, error: "Captcha check failed. Tick the box and retry." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: clean,
    password,
  });
  if (error) {
    if (/confirm/i.test(error.message))
      return {
        ok: false,
        error: "Please verify your email first — request a fresh code below.",
      };
    return { ok: false, error: "Invalid email or password." };
  }

  revalidatePath("/", "layout");
  redirect(safeNext(next));
}

// Step 1 (signup & reset): email a 6-digit code.
// Signup: refuses + flags `exists` when the email already has an account.
// Reset: refuses + flags `missing` when nothing exists to reset.
export async function requestOtp(
  email: string,
  mode: "up" | "reset",
  captcha: string | null
): Promise<OtpResult & { exists?: boolean; missing?: boolean }> {
  const clean = cleanEmail(email);
  if (!validEmail(clean)) return { ok: false, error: "Enter a valid email." };

  const ip = await clientIp();
  if (!(await verifyCaptcha(captcha, ip)))
    return { ok: false, error: "Captcha check failed. Tick the box and retry." };
  if (throttled(`otp-ip:${ip}`, ipHits, 20, 3600000))
    return { ok: false, error: "Too many requests. Try again later." };
  if (throttled(`otp-email:${clean}`, emailHits, 5, 3600000))
    return { ok: false, error: "Too many codes for this email. Try again later." };

  const supabase = await createClient();
  const send = (create: boolean) =>
    supabase.auth.signInWithOtp({
      email: clean,
      options: { shouldCreateUser: create },
    });

  if (mode === "up") {
    // Probe without creating: success means the account already exists.
    const probe = await send(false);
    if (!probe.error) return { ok: false, exists: true };
    if (/rate limit/i.test(probe.error.message))
      return { ok: false, error: "Too many codes sent. Wait a minute and retry." };
    // New address — send for real.
    const { error } = await send(true);
    if (error) {
      if (/rate limit/i.test(error.message))
        return { ok: false, error: "Too many codes sent. Wait a minute and retry." };
      return { ok: false, error: "Could not send code. Try again." };
    }
    return { ok: true };
  }

  // Reset: only existing accounts may receive a code (never create here).
  const { error } = await send(false);
  if (!error) return { ok: true };
  if (/rate limit/i.test(error.message))
    return { ok: false, error: "Too many codes sent. Wait a minute and retry." };
  return {
    ok: false,
    missing: true,
    error: "No account found with this email. Check it or sign up first.",
  };
}

// Step 2 (signup & reset): verify the code, then set the password.
// Proving the OTP proves email ownership, so this safely creates the
// password (signup) or replaces a forgotten one (reset).
export async function verifyOtpAndSetPassword(
  email: string,
  password: string,
  code: string,
  next: string
): Promise<OtpResult> {
  const clean = cleanEmail(email);
  const token = code.replace(/\D/g, "").slice(0, 6);
  if (!validEmail(clean)) return { ok: false, error: "Enter a valid email." };
  if (password.length < 8)
    return { ok: false, error: "Password must be at least 8 characters." };
  if (token.length !== 6) return { ok: false, error: "Enter the 6-digit code." };

  const supabase = await createClient();
  const { error: otpError } = await supabase.auth.verifyOtp({
    email: clean,
    token,
    type: "email",
  });
  if (otpError) {
    return { ok: false, error: "Wrong or expired code. Request a fresh one." };
  }

  const { error: pwError } = await supabase.auth.updateUser({ password });
  if (pwError) {
    return { ok: false, error: "Could not set password. Try again." };
  }

  revalidatePath("/", "layout");
  redirect(safeNext(next));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
