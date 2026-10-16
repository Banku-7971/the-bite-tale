// Pure distance math — safe to import anywhere (server + client).

export type ZoneConfig = {
  kitchenLat: number;
  kitchenLng: number;
  baseFee: number;
  baseKm: number;
  perKm: number;
  maxKm: number; // 0 = no limit
};

// Great-circle distance in km.
export function haversineKm(
  aLat: number,
  aLng: number,
  bLat: number,
  bLng: number
): number {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) *
      Math.cos((bLat * Math.PI) / 180) *
    Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export type FeeQuote =
  | { ok: true; distanceKm: number; fee: number }
  | { ok: false; outsideZone: true };

// Server-authoritative fee. Client previews with the same function,
// the server action recomputes and enforces.
// Model: inside the base km delivery is FREE; beyond it, base fee +
// per started extra km. No pin → flat base fee (never blocks checkout).
export function quoteDelivery(
  distKm: number | null,
  cfg: ZoneConfig
): FeeQuote {
  if (distKm === null || !Number.isFinite(distKm) || distKm < 0)
    return { ok: true, distanceKm: 0, fee: cfg.baseFee }; // no location → flat base fee
  const dist = Math.round(distKm * 10) / 10;
  if (cfg.maxKm > 0 && dist > cfg.maxKm) return { ok: false, outsideZone: true };
  if (dist <= cfg.baseKm) return { ok: true, distanceKm: dist, fee: 0 };
  const extra = Math.ceil(dist - cfg.baseKm);
  return { ok: true, distanceKm: dist, fee: cfg.baseFee + extra * cfg.perKm };
}

// Rough Kolkata bounding box — rejects junk/tampered coordinates.
export function inKolkata(lat: number, lng: number): boolean {
  return lat >= 22.2 && lat <= 22.9 && lng >= 88.0 && lng <= 88.7;
}
