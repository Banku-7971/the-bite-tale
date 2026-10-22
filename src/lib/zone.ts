import { createClient } from "@/lib/supabase/server";
import { DEFAULT_SETTINGS } from "@/lib/settings-shared";

// Live delivery-zone configuration. Admin-editable in the DB and never
// trusted from the client.

export type ZoneCfg = {
  kitchenLat: number;
  kitchenLng: number;
  baseFee: number;
  baseKm: number;
  perKm: number;
  maxKm: number;
  freeAt: number;
};

let cache: ZoneCfg | null = null;
let cachedAt = 0;
const TTL_MS = 30_000;

export async function loadZone(): Promise<ZoneCfg> {
  if (cache && Date.now() - cachedAt < TTL_MS) return cache;

  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("site_settings")
    .select("key,value")
    .in("key", [
      "delivery_fee",
      "free_delivery_at",
      "kitchen_lat",
      "kitchen_lng",
      "delivery_base_km",
      "delivery_per_km",
      "delivery_max_km",
    ]);

  const sv = new Map((rows ?? []).map((r) => [r.key, r.value]));
  const sNum = (k: string, fb: number) => {
    const n = Number(sv.get(k));
    return Number.isFinite(n) && n >= 0 ? n : fb;
  };
  const kitchenLat = Number(sv.get("kitchen_lat"));
  const kitchenLng = Number(sv.get("kitchen_lng"));

  const cfg: ZoneCfg = {
    kitchenLat: Number.isFinite(kitchenLat)
      ? kitchenLat
      : DEFAULT_SETTINGS.kitchenLat,
    kitchenLng: Number.isFinite(kitchenLng)
      ? kitchenLng
      : DEFAULT_SETTINGS.kitchenLng,
    baseFee: sNum("delivery_fee", DEFAULT_SETTINGS.deliveryFee),
    baseKm: sNum("delivery_base_km", DEFAULT_SETTINGS.baseKm),
    perKm: sNum("delivery_per_km", DEFAULT_SETTINGS.perKm),
    maxKm: sNum("delivery_max_km", DEFAULT_SETTINGS.maxKm),
    freeAt: sNum("free_delivery_at", DEFAULT_SETTINGS.freeDeliveryAt),
  };

  cache = cfg;
  cachedAt = Date.now();
  return cfg;
}
