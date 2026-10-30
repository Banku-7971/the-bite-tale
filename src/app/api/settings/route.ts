import { createClient } from "@/lib/supabase/server";
import { DEFAULT_SETTINGS } from "@/lib/settings-shared";
import { NextResponse } from "next/server";

// site_settings rows are snake_case DB keys; map them onto the camelCase
// SiteSettings shape so every consumer (footer, cart drawer) gets one shape.
const KEY_MAP: Record<string, string> = {
  phone: "phone",
  address: "address",
  hours: "hours",
  fssai: "fssai",
  announcement: "announcement",
  closed_note: "closedNote",
  delivery_fee: "deliveryFee",
  free_delivery_at: "freeDeliveryAt",
  kitchen_lat: "kitchenLat",
  kitchen_lng: "kitchenLng",
  base_km: "baseKm",
  per_km: "perKm",
  max_km: "maxKm",
  accepting_orders: "acceptingOrders",
};

const NUMERIC = new Set([
  "deliveryFee",
  "freeDeliveryAt",
  "kitchenLat",
  "kitchenLng",
  "baseKm",
  "perKm",
  "maxKm",
]);

export async function GET() {
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("site_settings")
    .select("key,value")
    .in("key", Object.keys(KEY_MAP));

  const obj: Record<string, string | number | boolean> = { ...DEFAULT_SETTINGS };

  for (const row of rows ?? []) {
    const target = KEY_MAP[row.key];
    if (!target) continue;
    if (target === "acceptingOrders") {
      obj[target] = row.value === "true";
    } else if (NUMERIC.has(target)) {
      obj[target] = Number(row.value);
    } else {
      obj[target] = row.value;
    }
  }

  return NextResponse.json(obj);
}
