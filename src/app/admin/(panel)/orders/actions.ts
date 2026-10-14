"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getAdminUser } from "@/lib/admin";
import { quoteDelivery } from "@/lib/distance";

const STATUSES = [
  "placed",
  "preparing",
  "out_for_delivery",
  "delivered",
  "cancelled",
] as const;

export async function updateOrderStatus(
  orderId: string,
  status: string
): Promise<{ ok: boolean; error?: string }> {
  if (!(await getAdminUser())) return { ok: false, error: "Not allowed." };
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId)
  )
    return { ok: false, error: "Bad order id." };
  if (!(STATUSES as readonly string[]).includes(status))
    return { ok: false, error: "Bad status." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("orders")
    .update({ status })
    .eq("id", orderId);

  if (error) return { ok: false, error: "Update failed. Try again." };
  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  return { ok: true };
}

export type ManualOrderInput = {
  name: string;
  phone: string;
  address: string;
  payment: "cod" | "upi";
  lines: { id: string; qty: number }[];
  distanceKm?: number;
};

// Staff-entered order (phone counter, walk-in…): same server-side price
// truth as checkout, then the caller opens the auto-created bill.
export async function createManualOrder(
  input: ManualOrderInput
): Promise<{ ok: boolean; orderId?: string; error?: string }> {
  if (!(await getAdminUser())) return { ok: false, error: "Not allowed." };

  const clean = (s: string, max: number) =>
    s.trim().replace(/\s+/g, " ").slice(0, max);
  const name = clean(input.name ?? "", 80);
  const phone = (input.phone ?? "").replace(/[\s-]/g, "");
  const address = clean(input.address ?? "", 500);
  const payment = input.payment === "upi" ? "upi" : "cod";
  const lines = (input.lines ?? [])
    .filter((l) => typeof l.id === "string" && Number.isFinite(l.qty))
    .map((l) => ({ id: l.id, qty: Math.floor(l.qty) }))
    .filter((l) => l.qty >= 1 && l.qty <= 20)
    .slice(0, 15);

  if (name.length < 2) return { ok: false, error: "Customer name too short." };
  if (!/^[6-9][0-9]{9}$/.test(phone))
    return { ok: false, error: "Enter a valid 10-digit mobile number." };
  if (address.length < 10)
    return { ok: false, error: "Address too short." };
  if (lines.length === 0) return { ok: false, error: "Add at least one dish." };
  const distKm =
    typeof input.distanceKm === "number" &&
    Number.isFinite(input.distanceKm) &&
    input.distanceKm >= 0 &&
    input.distanceKm <= 100
      ? Math.round(input.distanceKm * 10) / 10
      : null;

  const supabase = await createClient();
  const { data: menu, error: menuError } = await supabase
    .from("menu_items")
    .select("id,name,price_inr,is_available")
    .in(
      "id",
      lines.map((l) => l.id)
    );
  if (menuError || !menu || menu.length !== lines.length)
    return { ok: false, error: "A dish changed. Refresh and retry." };

  const priceOf = new Map(menu.map((m) => [m.id, m]));
  for (const m of menu) {
    if (!m.is_available)
      return { ok: false, error: `${m.name} is currently hidden.` };
  }
  const items = lines.map((l) => {
    const m = priceOf.get(l.id)!;
    return {
      menu_item_id: m.id,
      item_name: m.name,
      qty: l.qty,
      unit_price_inr: m.price_inr,
    };
  });
  const total = items.reduce((n, i) => n + i.qty * i.unit_price_inr, 0);
  if (total <= 0 || total > 50000)
    return { ok: false, error: "Order total looks wrong." };

  // Fee from live zone pricing (flat base fee when distance unknown).
  const { data: zoneRows } = await supabase
    .from("site_settings")
    .select("key,value")
    .in("key", ["delivery_fee", "delivery_base_km", "delivery_per_km"]);
  const zm = new Map((zoneRows ?? []).map((r) => [r.key, Number(r.value)]));
  const zNum = (k: string, fb: number) => {
    const n = zm.get(k);
    return typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : fb;
  };
  let deliveryFee = zNum("delivery_fee", 29);
  if (distKm !== null) {
    const q = quoteDelivery(distKm, {
      kitchenLat: 0,
      kitchenLng: 0,
      baseFee: deliveryFee,
      baseKm: zNum("delivery_base_km", 2),
      perKm: zNum("delivery_per_km", 8),
      maxKm: 0,
    });
    if (q.ok) deliveryFee = q.fee;
  }

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      customer_name: name,
      customer_phone: phone,
      address,
      total_inr: total,
      payment_method: payment,
      distance_km: distKm,
      delivery_fee: deliveryFee,
    })
    .select("id")
    .single();
  if (orderError || !order)
    return { ok: false, error: "Could not save the order." };

  const { error: itemsError } = await supabase.from("order_items").insert(
    items.map((i) => ({ ...i, order_id: order.id }))
  );
  if (itemsError) return { ok: false, error: "Order saved without items — check it." };

  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  return { ok: true, orderId: order.id };
}
