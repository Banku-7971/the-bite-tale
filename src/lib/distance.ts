
export type ZoneConfig = {
  kitchenLat: number;
  kitchenLng: number;
  baseFee: number;
  baseKm: number;
  perKm: number;
  maxKm: number;
};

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

export function quoteDelivery(
  distKm: number | null,
  cfg: ZoneConfig
): FeeQuote {
  if (distKm === null || !Number.isFinite(distKm) || distKm < 0)
    return { ok: true, distanceKm: 0, fee: cfg.baseFee };
  const dist = Math.round(distKm * 10) / 10;
  if (cfg.maxKm > 0 && dist > cfg.maxKm) return { ok: false, outsideZone: true };
  if (dist <= cfg.baseKm) return { ok: true, distanceKm: dist, fee: 0 };
  const extra = Math.ceil(dist - cfg.baseKm);
  return { ok: true, distanceKm: dist, fee: cfg.baseFee + extra * cfg.perKm };
}

export function inKolkata(lat: number, lng: number): boolean {
  return lat >= 22.2 && lat <= 22.9 && lng >= 88.0 && lng <= 88.7;
}
