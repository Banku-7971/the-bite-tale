"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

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

// Plain password sign-in (account must already exist + be confirmed).
export async function signInCustomer(
  email: string,
  password: string,
  next: string
): Promise<OtpResult & { done?: boolean }> {
  const clean = cleanEmail(email);
  if (!validEmail(clean) || password.length < 1)
    return { ok: false, error: "Invalid email or password." };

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
export async function requestOtp(email: string): Promise<OtpResult> {
  const clean = cleanEmail(email);
  if (!validEmail(clean)) return { ok: false, error: "Enter a valid email." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: clean,
    options: { shouldCreateUser: true },
  });
  if (error) {
    if (/rate limit/i.test(error.message))
      return { ok: false, error: "Too many codes sent. Wait a minute and retry." };
    return { ok: false, error: "Could not send code. Try again." };
  }
  return { ok: true };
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
