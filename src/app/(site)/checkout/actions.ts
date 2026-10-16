"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { DEFAULT_SETTINGS } from "@/lib/settings-shared";
import { verifyCaptcha } from "@/lib/captcha";
import { haversineKm, inKolkata, quoteDelivery } from "@/lib/distance";

export type OrderLine = { id: string; qty: number };

export type PlaceOrderInput = {
  name: string;
  phone: string;
  address: string;
  payment: "cod" | "upi";
  lines: OrderLine[];
  agreed: boolean;
  /** Honeypot — real users never fill this. Bots do. */
  website?: string;
  /** ms timestamp (client) when the form first rendered. */
  renderedAt?: number;
  /** Turnstile captcha token. */
  captcha?: string | null;
  /** Customer coordinates (GPS pin or geocoded address). */
  lat?: number;
  lng?: number;
};

export type PlaceOrderResult =
  | { ok: true; orderId: string; total: number; deliveryFee: number; distanceKm: number | null }
  | { ok: false; error: string };

function clean(s: string, max: number) {
  return s.trim().replace(/\s+/g, " ").slice(0, max);
}

// Best-effort per-instance flood guard (serverless instances are ephemeral,
// so the DB-backed per-phone limit below is the real enforcement).
const ipHits = new Map<string, number[]>();
function ipAllowed(ip: string): boolean {
  const now = Date.now();
  const windowStart = now - 60 * 60 * 1000;
  const hits = (ipHits.get(ip) ?? []).filter((t) => t > windowStart);
  hits.push(now);
  ipHits.set(ip, hits);
  if (ipHits.size > 5000) ipHits.clear();
  return hits.length <= 30;
}

export async function placeOrder(
  input: PlaceOrderInput
): Promise<PlaceOrderResult> {
  // ── Bot traps ──
  // Honeypot: silent fake success (humans never trigger it; bots move on).
  if (input.website && input.website.trim().length > 0) {
    return { ok: true, orderId: "00000000-0000-0000-0000-000000000000", total: 0, deliveryFee: 0, distanceKm: null };
  }
  // Time trap: honest retry error (a fast human just tries again).
  if (
    typeof input.renderedAt === "number" &&
    Number.isFinite(input.renderedAt) &&
    Date.now() - input.renderedAt < 2000
  ) {
    return { ok: false, error: "That was too fast — please review and try again." };
  }

  const h = await headers();
  const ip =
    h.get("x-forwarded-for")?.split(",")[0]?.trim().slice(0, 60) ?? "unknown";
  if (!ipAllowed(ip)) {
    return { ok: false, error: "Too many orders. Please try again later." };
  }

  const name = clean(input.name ?? "", 80);
  const phone = (input.phone ?? "").replace(/[\s-]/g, "");
  const address = clean(input.address ?? "", 500);
  const payment = input.payment === "upi" ? "upi" : "cod";
  const lines = (input.lines ?? [])
    .filter((l) => typeof l.id === "string" && Number.isFinite(l.qty))
    .map((l) => ({ id: l.id, qty: Math.floor(l.qty) }))
    .filter((l) => l.qty >= 1 && l.qty <= 20)
    .slice(0, 10);

  if (!input.agreed)
    return { ok: false, error: "Please accept the Terms to order." };
  if (name.length < 2) return { ok: false, error: "Please enter your name." };
  if (!/^[6-9][0-9]{9}$/.test(phone))
    return { ok: false, error: "Enter a valid 10-digit mobile number." };
  if (address.length < 10)
    return { ok: false, error: "Please enter your full delivery address." };
  if (lines.length === 0)
    return { ok: false, error: "Your cart is empty." };

  const supabase = await createClient();

  // Login is mandatory for ordering — checked here, never trusted from UI.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please log in to place your order." };

  if (!(await verifyCaptcha(input.captcha, ip)))
    return { ok: false, error: "Captcha check failed. Tick the box and retry." };

  // Live zone pricing (admin-editable, never client-trusted).
  const { data: settingsRows } = await supabase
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
  const sv = new Map((settingsRows ?? []).map((r) => [r.key, r.value]));
  const sNum = (k: string, fb: number) => {
    const n = Number(sv.get(k));
    return Number.isFinite(n) && n >= 0 ? n : fb;
  };
  const kitchenLat = Number(sv.get("kitchen_lat"));
  const kitchenLng = Number(sv.get("kitchen_lng"));
  const cfg = {
    kitchenLat: Number.isFinite(kitchenLat) ? kitchenLat : DEFAULT_SETTINGS.kitchenLat,
    kitchenLng: Number.isFinite(kitchenLng) ? kitchenLng : DEFAULT_SETTINGS.kitchenLng,
    baseFee: sNum("delivery_fee", DEFAULT_SETTINGS.deliveryFee),
    baseKm: sNum("delivery_base_km", DEFAULT_SETTINGS.baseKm),
    perKm: sNum("delivery_per_km", DEFAULT_SETTINGS.perKm),
    maxKm: sNum("delivery_max_km", DEFAULT_SETTINGS.maxKm),
  };
  const freeAt = sNum("free_delivery_at", DEFAULT_SETTINGS.freeDeliveryAt);

  // Customer pin (validated + bbox-checked — junk coordinates rejected).
  let distKm: number | null = null;
  if (
    typeof input.lat === "number" &&
    typeof input.lng === "number" &&
    Number.isFinite(input.lat) &&
    Number.isFinite(input.lng) &&
    inKolkata(input.lat, input.lng)
  ) {
    distKm = Math.round(haversineKm(cfg.kitchenLat, cfg.kitchenLng, input.lat, input.lng) * 10) / 10;
  }

  // DB-backed per-phone limit: max 5 orders/hour (survives serverless).
  const { data: recent } = await supabase.rpc("recent_order_count", {
    p_phone: phone,
  });
  if (typeof recent === "number" && recent >= 5) {
    return { ok: false, error: "Too many orders from this number. Try again later." };
  }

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

  // Distance fee: free above the threshold, else zone pricing.
  // No pin → flat base fee so checkout never blocks.
  let deliveryFee = total >= freeAt ? 0 : cfg.baseFee;
  if (total < freeAt && distKm !== null) {
    const q = quoteDelivery(distKm, cfg);
    if (!q.ok)
      return { ok: false, error: "Sorry — that address is outside our delivery zone." };
    deliveryFee = q.fee;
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
      user_id: user.id,
    })
    .select("id")
    .single();

  if (orderError || !order)
    return { ok: false, error: "Could not place the order. Try again." };

  const { error: itemsError } = await supabase.from("order_items").insert(
    items.map((i) => ({ ...i, order_id: order.id }))
  );

  if (itemsError)
    return { ok: true, orderId: order.id, total, deliveryFee, distanceKm: distKm };

  return { ok: true, orderId: order.id, total, deliveryFee, distanceKm: distKm };
}
