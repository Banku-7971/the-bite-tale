// Server-side geocoding (OpenStreetMap Nominatim).
//
// Runs on the server only, so customer addresses never leave the browser
// and the request carries a proper identifying User-Agent as the OSM usage
// policy requires (the old browser-side call had neither and was easy to
// bypass by simply not sending coordinates).
//
// The result is the AUTHORITATIVE distance used for delivery pricing —
// client-supplied coordinates are only ever a display hint.

import { SITE_URL } from "@/lib/site";

export type GeoPoint = { lat: number; lng: number };

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h
const cache = new Map<string, { point: GeoPoint; at: number }>();

function cacheGet(key: string): GeoPoint | null {
  const hit = cache.get(key);
  if (!hit) return null;
  if (Date.now() - hit.at > CACHE_TTL_MS) {
    cache.delete(key);
    return null;
  }
  return hit.point;
}

function cacheSet(key: string, point: GeoPoint): void {
  if (cache.size > 500) cache.clear();
  cache.set(key, { point, at: Date.now() });
}

/**
 * Best-effort lookup of an address to coordinates.
 * Returns null when the address cannot be resolved — callers must treat that
 * as "distance unknown", never as "distance zero".
 */
export async function geocodeAddress(address: string): Promise<GeoPoint | null> {
  const query = address.trim().replace(/\s+/g, " ");
  if (query.length < 10) return null;

  const key = query.toLowerCase();
  const cached = cacheGet(key);
  if (cached) return cached;

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);

    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "1");
    url.searchParams.set("countrycodes", "in");
    url.searchParams.set("q", `${query}, Kolkata, West Bengal, India`);

    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: {
        Accept: "application/json",
        // OSM Nominatim usage policy: identify the application.
        "User-Agent": `TheBiteTale/1.0 (+${SITE_URL})`,
      },
    });
    clearTimeout(timer);

    if (!res.ok) return null;
    const body = (await res.json()) as unknown;
    if (!Array.isArray(body) || body.length === 0) return null;

    const hit = body[0] as { lat?: string; lon?: string };
    const lat = Number(hit.lat);
    const lng = Number(hit.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;

    const point = { lat, lng };
    cacheSet(key, point);
    return point;
  } catch {
    return null;
  }
}
