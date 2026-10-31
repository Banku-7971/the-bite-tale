import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import {
  DEFAULT_SETTINGS,
  type PhoneRow,
  type SiteSettings,
} from "./settings-shared";

export type { SiteSettings };

export const SETTINGS_TAG = "site-settings";

// Placeholder values that must never reach the UI (the seeded FSSAI
// number is literally "[ADD YOUR NUMBER]").
function isPlaceholder(v: string | undefined): boolean {
  if (!v) return true;
  const t = v.trim();
  if (!t) return true;
  return /^\[.*\]$/.test(t) || /\badd your\b/i.test(t) || /^n\/?a$/i.test(t);
}

function num(v: string | undefined, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

function coord(v: string | undefined, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) && n >= -180 && n <= 180 ? n : fallback;
}

// The phone rows are stored as one JSON string under the "phones" key.
// Anything missing/legacy falls back to the single old "phone" value so
// the admin repeater always shows at least the current number.
function parsePhones(
  raw: unknown,
  legacyPhone: string
): PhoneRow[] {
  let rows: PhoneRow[] = [];
  if (typeof raw === "string" && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        rows = parsed
          .map((r) => ({
            label: String(r?.label ?? "").trim().slice(0, 30),
            number: String(r?.number ?? "").trim().slice(0, 30),
          }))
          .filter((r) => r.number.replace(/\D/g, "").length >= 7);
      }
    } catch {
      rows = [];
    }
  }
  if (rows.length === 0 && legacyPhone.trim()) {
    rows = [{ label: "Orders / WhatsApp", number: legacyPhone.trim().slice(0, 30) }];
  }
  return rows.length ? rows : DEFAULT_SETTINGS.phones;
}

// Never throws — falls back to defaults if Supabase hiccups.
export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife("minutes");
  cacheTag(SETTINGS_TAG);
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
    const fssai = m.get("fssai");
    const phone = get("phone", DEFAULT_SETTINGS.phone).slice(0, 30);
    const phones = parsePhones(m.get("phones"), phone);
    return {
      phone,
      phones,
      address: get("address", DEFAULT_SETTINGS.address).slice(0, 200),
      hours: get("hours", DEFAULT_SETTINGS.hours).slice(0, 80),
      fssai: isPlaceholder(fssai) ? "" : fssai!.slice(0, 30),
      deliveryFee: num(m.get("delivery_fee"), DEFAULT_SETTINGS.deliveryFee),
      freeDeliveryAt: num(
        m.get("free_delivery_at"),
        DEFAULT_SETTINGS.freeDeliveryAt
      ),
      announcement: (m.get("announcement") ?? "").slice(0, 160),
      kitchenLat: coord(m.get("kitchen_lat"), DEFAULT_SETTINGS.kitchenLat),
      kitchenLng: coord(m.get("kitchen_lng"), DEFAULT_SETTINGS.kitchenLng),
      baseKm:
        Number.isFinite(baseKmRaw) && baseKmRaw >= 0
          ? Math.round(baseKmRaw * 10) / 10
          : DEFAULT_SETTINGS.baseKm,
      perKm: num(m.get("delivery_per_km"), DEFAULT_SETTINGS.perKm),
      maxKm: num(m.get("delivery_max_km"), DEFAULT_SETTINGS.maxKm),
      // Anything other than an explicit "false" means the kitchen is open.
      acceptingOrders: (m.get("accepting_orders") ?? "true").trim() !== "false",
      closedNote: (m.get("closed_note") ?? "").slice(0, 120),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}
