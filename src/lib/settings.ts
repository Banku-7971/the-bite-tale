import { cacheLife } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { DEFAULT_SETTINGS, type SiteSettings } from "./settings-shared";

export type { SiteSettings };

function num(v: string | undefined, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

function coord(v: string | undefined, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) && n >= -180 && n <= 180 ? n : fallback;
}

// Never throws — falls back to defaults if Supabase hiccups.
export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife("minutes");
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("site_settings")
      .select("key,value");
    if (error || !data) return DEFAULT_SETTINGS;
    const m = new Map(data.map((r) => [r.key, r.value]));
    const get = (k: string, fb: string) => {
      const v = m.get(k);
      return typeof v === "string" && v.length > 0 ? v : fb;
    };
    const baseKmRaw = Number(m.get("delivery_base_km"));
    return {
      phone: get("phone", DEFAULT_SETTINGS.phone).slice(0, 30),
      address: get("address", DEFAULT_SETTINGS.address).slice(0, 200),
      hours: get("hours", DEFAULT_SETTINGS.hours).slice(0, 80),
      fssai: (m.get("fssai") ?? DEFAULT_SETTINGS.fssai).slice(0, 30),
      deliveryFee: num(m.get("delivery_fee"), DEFAULT_SETTINGS.deliveryFee),
      freeDeliveryAt: num(m.get("free_delivery_at"), DEFAULT_SETTINGS.freeDeliveryAt),
      announcement: (m.get("announcement") ?? "").slice(0, 160),
      kitchenLat: coord(m.get("kitchen_lat"), DEFAULT_SETTINGS.kitchenLat),
      kitchenLng: coord(m.get("kitchen_lng"), DEFAULT_SETTINGS.kitchenLng),
      baseKm:
        Number.isFinite(baseKmRaw) && baseKmRaw >= 0
          ? Math.round(baseKmRaw * 10) / 10
          : DEFAULT_SETTINGS.baseKm,
      perKm: num(m.get("delivery_per_km"), DEFAULT_SETTINGS.perKm),
      maxKm: num(m.get("delivery_max_km"), DEFAULT_SETTINGS.maxKm),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}
