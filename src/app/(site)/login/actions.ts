"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error: string | null; info: string | null };

function safeNext(v: FormDataEntryValue | null): string {
  const s = String(v ?? "");
  return s.startsWith("/") && !s.startsWith("//") ? s.slice(0, 200) : "/";
}

function validEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Site origin for confirmation/reset links (skipped on localhost so the
// dashboard allow-list never blocks local testing).
async function siteOrigin(): Promise<string | null> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  if (!host || host.includes("localhost")) return null;
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${host}`;
}

export async function signInCustomer(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 120);
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));

  if (!validEmail(email) || password.length < 1)
    return { error: "Invalid email or password.", info: null };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (/confirm/i.test(error.message))
      return {
        error: null,
        info: "Please confirm your email first — check your inbox for our link.",
      };
    return { error: "Invalid email or password.", info: null };
  }

  revalidatePath("/", "layout");
  redirect(next);
}

export async function signUpCustomer(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 120);
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));

  if (!validEmail(email)) return { error: "Enter a valid email.", info: null };
  if (password.length < 8)
    return { error: "Password must be at least 8 characters.", info: null };

  const supabase = await createClient();
  const origin = await siteOrigin();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: origin
      ? { emailRedirectTo: `${origin}/login?confirmed=1&next=${encodeURIComponent(next)}` }
      : undefined,
  });
  if (error) {
    if (/already|registered|exists/i.test(error.message))
      return { error: "This email already has an account. Sign in instead.", info: null };
    return { error: "Could not create account. Try again.", info: null };
  }

  // Email confirmation OFF → signed in immediately.
  if (data.session) {
    revalidatePath("/", "layout");
    redirect(next);
  }
  return {
    error: null,
    info: "Account created! Click the confirmation link we emailed you, then sign in.",
  };
}

export async function sendPasswordReset(
  _prev: AuthState,
  formData: FormData
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 120);
  if (!validEmail(email)) return { error: "Enter a valid email.", info: null };

  const supabase = await createClient();
  const origin = await siteOrigin();
  // Always respond the same — never reveal whether the email exists.
  await supabase.auth.resetPasswordForEmail(email, origin ? { redirectTo: `${origin}/login` } : undefined);
  return {
    error: null,
    info: "If that email has an account, a reset link is on its way.",
  };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
