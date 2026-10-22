// Redirect targets must stay on this site.
//
// A naive `startsWith("/") && !startsWith("//")` check is NOT enough:
// browsers normalise "\" to "/" in a URL path, so "/\evil.com" is treated
// as the protocol-relative "//evil.com" and leaves the site entirely.
// Verified: new URL("/\\evil.com", "https://site.tld").href === "https://evil.com/".

const FALLBACK_ORIGIN = "https://placeholder.invalid";

/**
 * Returns `next` only when it is a plain absolute path on this origin.
 * Anything else (protocol-relative, backslash tricks, control characters,
 * CRLF injection, absolute URLs) collapses to `fallback`.
 */
export function safeNextPath(
  next: string | null | undefined,
  fallback = "/"
): string {
  if (typeof next !== "string") return fallback;

  const raw = next.trim();
  if (!raw || raw.length > 200) return fallback;

  // Must be an absolute path…
  if (!raw.startsWith("/")) return fallback;
  // …but not protocol-relative…
  if (raw.startsWith("//")) return fallback;
  // …and no backslashes anywhere (the "/\evil.com" bypass).
  if (raw.includes("\\")) return fallback;
  // No control characters (covers \r \n \t — header injection + smuggling).
  if (/[\u0000-\u001f\u007f]/.test(raw)) return fallback;
  // No scheme-looking prefix ("/javascript:…", "/data:…").
  if (/^\/[a-z0-9+.-]*:/i.test(raw)) return fallback;

  // Final gate: parse it against a throwaway origin. Anything that resolves
  // to a different origin is rejected — this catches every parser quirk.
  try {
    const url = new URL(raw, FALLBACK_ORIGIN);
    if (url.origin !== FALLBACK_ORIGIN) return fallback;
  } catch {
    return fallback;
  }

  return raw;
}
