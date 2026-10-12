"use server";

import { createClient } from "@/lib/supabase/server";

export type OrderLine = { id: string; qty: number };

export type PlaceOrderInput = {
  name: string;
  phone: string;
  address: string;
  payment: "cod" | "upi";
  lines: OrderLine[];
};

export type PlaceOrderResult =
  | { ok: true; orderId: string; total: number }
  | { ok: false; error: string };

function clean(s: string, max: number) {
  return s.trim().replace(/\s+/g, " ").slice(0, max);
}

export async function placeOrder(
  input: PlaceOrderInput
): Promise<PlaceOrderResult> {
  const name = clean(input.name ?? "", 80);
  const phone = (input.phone ?? "").replace(/[\s-]/g, "");
  const address = clean(input.address ?? "", 500);
  const payment = input.payment === "upi" ? "upi" : "cod";
  const lines = (input.lines ?? [])
    .filter((l) => typeof l.id === "string" && Number.isFinite(l.qty))
    .map((l) => ({ id: l.id, qty: Math.floor(l.qty) }))
    .filter((l) => l.qty >= 1 && l.qty <= 20)
    .slice(0, 10);

  if (name.length < 2) return { ok: false, error: "Please enter your name." };
  if (!/^[6-9][0-9]{9}$/.test(phone))
    return { ok: false, error: "Enter a valid 10-digit mobile number." };
  if (address.length < 10)
    return { ok: false, error: "Please enter your full delivery address." };
  if (lines.length === 0)
    return { ok: false, error: "Your cart is empty." };

  const supabase = await createClient();
  const ids = lines.map((l) => l.id);

  // Authoritative prices — never trust client totals.
  const { data: menu, error: menuError } = await supabase
    .from("menu_items")
    .select("id,name,price_inr,is_available")
    .in("id", ids);

  if (menuError || !menu || menu.length !== ids.length)
    return { ok: false, error: "Some items changed. Please review your cart." };

  const priceOf = new Map(menu.map((m) => [m.id, m]));
  for (const m of menu) {
    if (!m.is_available)
      return { ok: false, error: `${m.name} just sold out. Remove it and retry.` };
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
  if (total <= 0 || total > 20000)
    return { ok: false, error: "Order total looks wrong. Try again." };

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      customer_name: name,
      customer_phone: phone,
      address,
      total_inr: total,
      payment_method: payment,
    })
    .select("id")
    .single();

  if (orderError || !order)
    return { ok: false, error: "Could not place the order. Try again." };

  const { error: itemsError } = await supabase.from("order_items").insert(
    items.map((i) => ({ ...i, order_id: order.id }))
  );

  if (itemsError)
    return { ok: true, orderId: order.id, total };

  return { ok: true, orderId: order.id, total };
}
