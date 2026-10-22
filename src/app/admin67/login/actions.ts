"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { verifyCaptcha } from "@/lib/captcha";
import { rateLimit } from "@/lib/rate-limit";

// `attempt` ticks on every failed submit so the client can remount the
// Turnstile widget (a captcha token is single-use).
export type LoginState = { error: string | null; attempt: number };

const CAPTCHA_ACTION = "admin_login";

async function clientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim().slice(0, 60) ?? "unknown"
  );
}

// Generic error on purpose — never reveal whether the email exists.
export async function signIn(
  prev: LoginState,
  formData: FormData
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase()
    .slice(0, 120);
  const password = String(formData.get("password") ?? "");
  const captcha = String(formData.get("captcha") ?? "");
  const attempt = (prev?.attempt ?? 0) + 1;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 1) {
    return { error: "Invalid email or password.", attempt };
  }

  const ip = await clientIp();

  // Brute-force guards on the staff door.
  if (!rateLimit(`admin-signin-ip:${ip}`, 15, 15 * 60 * 1000))
    return { error: "Too many attempts. Wait a few minutes and retry.", attempt };
  if (!rateLimit(`admin-signin-email:${email}`, 8, 15 * 60 * 1000))
    return { error: "Too many attempts. Wait a few minutes and retry.", attempt };

  if (!(await verifyCaptcha(captcha, ip, CAPTCHA_ACTION)))
    return { error: "Captcha check failed. Tick the box and retry.", attempt };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) return { error: "Invalid email or password.", attempt };
  redirect("/admin67");
}
