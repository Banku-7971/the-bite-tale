"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getAdminUser } from "@/lib/admin";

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

  if (phone.length < 10) return { ok: false, error: "Phone looks too short." };
  if (address.length < 5) return { ok: false, error: "Address too short." };
  if (!Number.isInteger(deliveryFee) || deliveryFee < 0 || deliveryFee > 500)
    return { ok: false, error: "Delivery fee must be ₹0–₹500." };
  if (!Number.isInteger(freeDeliveryAt) || freeDeliveryAt < 0 || freeDeliveryAt > 20000)
    return { ok: false, error: "Free-delivery limit must be ₹0–₹20,000." };

  const supabase = await createClient();
  const rows = [
    { key: "phone", value: phone },
    { key: "address", value: address },
    { key: "hours", value: hours },
    { key: "fssai", value: fssai },
    { key: "announcement", value: announcement },
    { key: "delivery_fee", value: String(deliveryFee) },
    { key: "free_delivery_at", value: String(freeDeliveryAt) },
  ];
  const { error } = await supabase
    .from("site_settings")
    .upsert(rows, { onConflict: "key" });
  if (error) return { ok: false, error: "Save failed. Try again." };

  revalidatePath("/", "layout");
  return { ok: true };
}
