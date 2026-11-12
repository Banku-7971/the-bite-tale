
const FALLBACK_ORIGIN = "https://placeholder.invalid";

export function safeNextPath(
  next: string | null | undefined,
  fallback = "/"
): string {
  if (typeof next !== "string") return fallback;

  const raw = next.trim();
  if (!raw || raw.length > 200) return fallback;

  if (!raw.startsWith("/")) return fallback;
  if (raw.startsWith("//")) return fallback;
  if (raw.includes("\\")) return fallback;
  if (/[\u0000-\u001f\u007f]/.test(raw)) return fallback;
  if (/^\/[a-z0-9+.-]*:/i.test(raw)) return fallback;

  try {
    const url = new URL(raw, FALLBACK_ORIGIN);
    if (url.origin !== FALLBACK_ORIGIN) return fallback;
  } catch {
    return fallback;
  }

  return raw;
}
