import { createClient } from "@/lib/supabase/server";
import { DEFAULT_SETTINGS } from "@/lib/settings-shared";
import { NextResponse } from "next/server";

export async function GET() {
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("site_settings")
    .select("key,value")
    .in("key", [
      "phone",
      "address",
      "hours",
      "fssai",
      "delivery_fee",
      "free_delivery_at",
      "announcement",
      "kitchen_lat",
      "kitchen_lng",
      "base_km",
      "per_km",
      "max_km",
      "accepting_orders",
      "closed_note",
    ]);

  const obj: Record<string, string | number | boolean> = { ...DEFAULT_SETTINGS };

  if (rows) {
    for (const row of rows) {
      const key = row.key;
      const val = row.value;
      if (key === "delivery_fee" || key === "free_delivery_at" || key === "base_km" || key === "per_km" || key === "max_km") {
        obj[key] = Number(val);
      } else if (key === "kitchen_lat" || key === "kitchen_lng") {
        obj[key] = Number(val);
      } else if (key === "accepting_orders") {
        obj[key] = val === "true";
      } else {
        obj[key] = val;
      }
    }
  }

  return NextResponse.json(obj);
}