"use server";

import { revalidatePath, updateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getAdminUser } from "@/lib/admin";
import { SETTINGS_TAG } from "@/lib/settings";

export type SaveResult = { ok: boolean; error?: string };

// Only known keys, strictly validated — unknown keys are ignored.
export async function saveSettings(
  formData: FormData
): Promise<SaveResult> {
  if (!(await getAdminUser())) return { ok: false, error: "Not allowed." };

  const str = (k: string, max: number) =>
    String(formData.get(k) ?? "").trim().slice(0, max);
  const phone = str("phone", 30);
  const address = str("address", 200);
  const hours = str("hours", 80);
  const fssai = str("fssai", 30);
  const announcement = str("announcement", 160);
  const deliveryFee = Math.floor(Number(formData.get("delivery_fee")));
  const freeDeliveryAt = Math.floor(Number(formData.get("free_delivery_at")));
  const kitchenLat = Number(formData.get("kitchen_lat"));
  const kitchenLng = Number(formData.get("kitchen_lng"));
  const baseKm = Number(formData.get("delivery_base_km"));
  const perKm = Math.floor(Number(formData.get("delivery_per_km")));
  const maxKm = Math.floor(Number(formData.get("delivery_max_km")));

  if (phone.length < 10) return { ok: false, error: "Phone looks too short." };
  if (address.length < 5) return { ok: false, error: "Address too short." };
  if (!Number.isInteger(deliveryFee) || deliveryFee < 0 || deliveryFee > 500)
    return { ok: false, error: "Delivery fee must be ₹0–₹500." };
  if (!Number.isInteger(freeDeliveryAt) || freeDeliveryAt < 0 || freeDeliveryAt > 20000)
    return { ok: false, error: "Free-delivery limit must be ₹0–₹20,000." };
  if (!Number.isFinite(kitchenLat) || kitchenLat < -90 || kitchenLat > 90)
    return { ok: false, error: "Kitchen latitude looks wrong." };
  if (!Number.isFinite(kitchenLng) || kitchenLng < -180 || kitchenLng > 180)
    return { ok: false, error: "Kitchen longitude looks wrong." };
  if (!Number.isFinite(baseKm) || baseKm < 0 || baseKm > 50)
    return { ok: false, error: "Base km must be 0–50." };
  if (!Number.isInteger(perKm) || perKm < 0 || perKm > 200)
    return { ok: false, error: "Per-km rate must be ₹0–₹200." };
  if (!Number.isInteger(maxKm) || maxKm < 0 || maxKm > 100)
    return { ok: false, error: "Max km must be 0–100 (0 = no limit)." };

  const supabase = await createClient();
  const rows = [
    { key: "phone", value: phone },
    { key: "address", value: address },
    { key: "hours", value: hours },
    { key: "fssai", value: fssai },
    { key: "announcement", value: announcement },
    { key: "delivery_fee", value: String(deliveryFee) },
    { key: "free_delivery_at", value: String(freeDeliveryAt) },
    { key: "kitchen_lat", value: String(kitchenLat) },
    { key: "kitchen_lng", value: String(kitchenLng) },
    { key: "delivery_base_km", value: String(baseKm) },
    { key: "delivery_per_km", value: String(perKm) },
    { key: "delivery_max_km", value: String(maxKm) },
  ];
  const { error } = await supabase
    .from("site_settings")
    .upsert(rows, { onConflict: "key" });
  if (error) return { ok: false, error: "Save failed. Try again." };

  // Expire the cached settings immediately so the change is live at once.
  updateTag(SETTINGS_TAG);
  revalidatePath("/", "layout");
  return { ok: true };
}
