import { headers } from "next/headers";
import { SITE_URL } from "@/lib/site";

// Cloudflare Turnstile verification.
//
// NOTE: this file deliberately has NO "use server" directive. A "use server"
// module exposes every export as a callable HTTP endpoint — the captcha
// verifier does not need to be one. It is imported only by server actions,
// so it stays on the server.

function stripPort(host: string): string {
  return host.trim().toLowerCase().replace(/:\d+$/, "");
}

/**
 * Hosts a challenge may legitimately be solved on.
 *
 * The host the request actually arrived on is always allowed — that keeps
 * the check working on any deployment domain (staging, preview, custom
 * domain) without extra configuration. The canonical site URL, localhost
 * and any explicitly allow-listed hosts are added on top. A token solved
 * on some *other* site still fails.
 */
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
    /* no request context (e.g. a background call) — fall through */
  }

  try {
    hosts.add(stripPort(new URL(SITE_URL).host));
  } catch {
    /* SITE_URL is always valid in practice */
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

/**
 * Verifies a Turnstile token. Fail-closed: a missing secret, a network
 * failure, a bad token, a hostname mismatch or an action mismatch all
 * return false.
 *
 * @param action the action string the widget was rendered with. When given
 *               AND echoed back by Cloudflare, the response must carry the
 *               exact same action — this stops a token minted for
 *               "checkout" from being replayed on "login".
 */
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

    // Hostname binding — a token solved on another site must not be reused.
    if (data.hostname) {
      const allowed = await allowedHostnames();
      const host = data.hostname.trim().toLowerCase();
      if (!allowed.has(host) && !allowed.has(stripPort(host))) return false;
    }

    // Action binding — one widget per purpose. Only enforced when
    // Cloudflare echoes the action back, so a missing field can never lock
    // a legitimate user out.
    if (action && data.action && data.action !== action) return false;

    return true;
  } catch {
    return false;
  }
}
