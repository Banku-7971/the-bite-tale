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

// One flow for login + signup + "forgot": email a 6-digit code
// (creates the account on first use — no passwords exist to forget).
export async function sendOtp(email: string): Promise<OtpResult> {
  const clean = email.trim().toLowerCase().slice(0, 120);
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

export async function verifyOtp(
  email: string,
  code: string,
  next: string
): Promise<OtpResult> {
  const clean = email.trim().toLowerCase().slice(0, 120);
  const token = code.replace(/\D/g, "").slice(0, 6);
  if (!validEmail(clean)) return { ok: false, error: "Enter a valid email." };
  if (token.length !== 6) return { ok: false, error: "Enter the 6-digit code." };

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    email: clean,
    token,
    type: "email",
  });
  if (error) {
    return { ok: false, error: "Wrong or expired code. Request a fresh one." };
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
