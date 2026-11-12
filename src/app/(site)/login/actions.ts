"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { clientIp } from "@/lib/ip";
import { verifyCaptcha } from "@/lib/captcha";
import { rateLimit } from "@/lib/rate-limit";
import { safeNextPath } from "@/lib/safe-redirect";

export type OtpResult = { ok: boolean; error?: string };

const CAPTCHA_ACTION = "login";

function validEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function cleanEmail(email: string) {
  return email.trim().toLowerCase().slice(0, 120);
}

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

  if (!rateLimit(`signin-ip:${ip}`, 30, 15 * 60 * 1000))
    return { ok: false, error: "Too many attempts. Try again in a few minutes." };
  if (!rateLimit(`signin-email:${clean}`, 10, 15 * 60 * 1000))
    return { ok: false, error: "Too many attempts. Try again in a few minutes." };

  if (!(await verifyCaptcha(captcha, ip, CAPTCHA_ACTION)))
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
  redirect(safeNextPath(next));
}

export async function requestOtp(
  email: string,
  mode: "up" | "reset",
  captcha: string | null
): Promise<OtpResult & { exists?: boolean; missing?: boolean }> {
  const clean = cleanEmail(email);
  if (!validEmail(clean)) return { ok: false, error: "Enter a valid email." };

  const ip = await clientIp();
  if (!(await verifyCaptcha(captcha, ip, CAPTCHA_ACTION)))
    return { ok: false, error: "Captcha check failed. Tick the box and retry." };
  if (!rateLimit(`otp-ip:${ip}`, 20, 60 * 60 * 1000))
    return { ok: false, error: "Too many requests. Try again later." };
  if (!rateLimit(`otp-email:${clean}`, 5, 60 * 60 * 1000))
    return { ok: false, error: "Too many codes for this email. Try again later." };

  const supabase = await createClient();
  const send = (create: boolean) =>
    supabase.auth.signInWithOtp({
      email: clean,
      options: { shouldCreateUser: create },
    });

  if (mode === "up") {
    const probe = await send(false);
    if (!probe.error) return { ok: false, exists: true };
    if (/rate limit|too many/i.test(probe.error.message))
      return { ok: false, error: "Too many codes sent. Wait a minute and retry." };
    const { error } = await send(true);
    if (error) {
      if (/rate limit|too many/i.test(error.message))
        return { ok: false, error: "Too many codes sent. Wait a minute and retry." };
      return { ok: false, error: "Could not send code. Try again." };
    }
    return { ok: true };
  }

  const { error } = await send(false);
  if (!error) return { ok: true };
  if (/rate limit|too many/i.test(error.message))
    return { ok: false, error: "Too many codes sent. Wait a minute and retry." };
  if (/signups not allowed/i.test(error.message)) {
    return { ok: true };
  }
  return { ok: false, error: "Could not send code. Try again." };
}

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

  const ip = await clientIp();
  if (!rateLimit(`verify-ip:${ip}`, 40, 15 * 60 * 1000))
    return { ok: false, error: "Too many attempts. Request a fresh code." };
  if (!rateLimit(`verify-email:${clean}`, 10, 15 * 60 * 1000))
    return { ok: false, error: "Too many attempts. Request a fresh code." };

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
  redirect(safeNextPath(next));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/");
}
