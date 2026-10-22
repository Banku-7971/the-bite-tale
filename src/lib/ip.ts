import { headers } from "next/headers";

/**
 * Best-effort client IP for advisory rate limiting.
 *
 * Uses the LAST `x-forwarded-for` hop, not the first: proxies *append* the
 * real client address, so the first entry is attacker-supplied. A client that
 * rotates a fake leading value used to reset every throttle on each request.
 * The last entry is the one added by the nearest trusted proxy (Vercel).
 *
 * Never use this for anything security-critical — it remains spoofable by
 * anyone who can reach the origin directly. The authoritative limits live in
 * Postgres (`place_order` enforces orders/phone/hour).
 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const last = hops[hops.length - 1];
    if (last) return last.slice(0, 60);
  }
  return h.get("x-real-ip")?.trim().slice(0, 60) || "unknown";
}
