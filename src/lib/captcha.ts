import { headers } from "next/headers";
import { SITE_URL } from "@/lib/site";

function stripPort(host: string): string {
  return host.trim().toLowerCase().replace(/:\d+$/, "");
}

async function allowedHostnames(): Promise<Set<string>> {
  const hosts = new Set<string>(["localhost", "127.0.0.1", "[::1]"]);

  try {
    const h = await headers();
    const forwarded = h.get("x-forwarded-host")?.split(",")[0];
    const host = forwarded ?? h.get("host");
    if (host) {
      const raw = host.trim().toLowerCase();
      hosts.add(raw);
      hosts.add(stripPort(raw));
    }
  } catch {
  }

  try {
    hosts.add(stripPort(new URL(SITE_URL).host));
  } catch {
  }

  for (const extra of (process.env.CAPTCHA_ALLOWED_HOSTNAMES ?? "")
    .split(",")
    .map((h) => h.trim())
    .filter(Boolean)) {
    hosts.add(extra.toLowerCase());
    hosts.add(stripPort(extra));
  }

  return hosts;
}

export async function verifyCaptcha(
  token: string | undefined | null,
  ip?: string,
  action?: string
): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || !token) return false;
  if (token.length > 2048) return false;

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          secret,
          response: token,
          ...(ip ? { remoteip: ip } : {}),
        }).toString(),
        signal: ctrl.signal,
      }
    );
    clearTimeout(timer);
    if (!res.ok) return false;

    const data = (await res.json()) as {
      success?: boolean;
      hostname?: string;
      action?: string;
      "error-codes"?: string[];
    };
    if (data.success !== true) return false;

    if (data.hostname) {
      const allowed = await allowedHostnames();
      const host = data.hostname.trim().toLowerCase();
      if (!allowed.has(host) && !allowed.has(stripPort(host))) return false;
    }

    if (action && data.action && data.action !== action) return false;

    return true;
  } catch {
    return false;
  }
}
