"use server";

import { clientIp } from "@/lib/ip";
import { createClient } from "@/lib/supabase/server";
import { verifyCaptcha } from "@/lib/captcha";
import { rateLimit } from "@/lib/rate-limit";
import { haversineKm, inKolkata, quoteDelivery } from "@/lib/distance";
import { geocodeAddress } from "@/lib/geocode";
import { loadZone, type ZoneCfg } from "@/lib/zone";
import { getSiteSettings } from "@/lib/settings";

export type OrderLine = { id: string; qty: number; addons?: string[] };

export type PlaceOrderInput = {
  name: string;
  phone: string;
  address: string;
  payment: "cod" | "upi";
  lines: OrderLine[];
  agreed: boolean;
  website?: string;
  renderedAt?: number;
  captcha?: string | null;
  lat?: number;
  lng?: number;
  coupon?: string | null;
};

export type PlaceOrderResult =
  | {
      ok: true;
      orderId: string;
      total: number;
      discount: number;
      deliveryFee: number;
      grandTotal: number;
      distanceKm: number | null;
      couponCode: string | null;
    }
  | { ok: false; error: string };

export type CouponPreview =
  | {
      ok: true;
      code: string;
      description: string;
      discount: number;
      deliveryDiscount: number;
      deliveryFee: number;
      grandTotal: number;
    }
  | { ok: false; error: string };

export type DeliveryPreview = {
  ok: boolean;
  distanceKm: number | null;
  fee: number;
  outsideZone: boolean;
};

const CAPTCHA_ACTION = "checkout";

function clean(s: string, max: number) {
  return s.trim().replace(/\s+/g, " ").slice(0, max);
}

async function resolveDelivery(
  address: string,
  cfg: ZoneCfg,
  hint?: { lat?: number; lng?: number }
): Promise<
  | { ok: true; fee: number; distanceKm: number | null }
  | { ok: false; error: string }
> {
  const geo = await geocodeAddress(address);

  if (!geo) {
    if (
      hint &&
      typeof hint.lat === "number" &&
      typeof hint.lng === "number" &&
      Number.isFinite(hint.lat) &&
      Number.isFinite(hint.lng)
    ) {
      const d = haversineKm(cfg.kitchenLat, cfg.kitchenLng, hint.lat, hint.lng);
      if (d > Math.max(cfg.maxKm, 12) + 20) {
        return {
          ok: false,
          error: "Sorry — that address looks outside our delivery zone.",
        };
      }
    }
    return { ok: true, fee: cfg.baseFee, distanceKm: null };
  }

  if (!inKolkata(geo.lat, geo.lng)) {
    return {
      ok: false,
      error: "Sorry — we don't deliver to that address yet.",
    };
  }

  const distanceKm = Math.round(haversineKm(cfg.kitchenLat, cfg.kitchenLng, geo.lat, geo.lng) * 10) / 10;
  const q = quoteDelivery(distanceKm, cfg);
  if (!q.ok) {
    return {
      ok: false,
      error: "Sorry — that address is outside our delivery zone.",
    };
  }
  return { ok: true, fee: q.fee, distanceKm };
}

export async function previewDelivery(
  address: string,
  subtotal: number
): Promise<DeliveryPreview> {
  const addr = clean(address ?? "", 500);
  if (addr.length < 10) {
    return { ok: false, distanceKm: null, fee: 0, outsideZone: false };
  }
  const ip = await clientIp();
  if (!rateLimit(`preview-ip:${ip}`, 120, 60 * 60 * 1000)) {
    return { ok: false, distanceKm: null, fee: 0, outsideZone: false };
  }

  const cfg = await loadZone();
  const res = await resolveDelivery(addr, cfg);
  if (!res.ok) {
    return { ok: false, distanceKm: null, fee: cfg.baseFee, outsideZone: true };
  }
  const free = Number.isFinite(subtotal) && subtotal >= cfg.freeAt;
  return {
    ok: true,
    distanceKm: res.distanceKm,
    fee: free ? 0 : res.fee,
    outsideZone: false,
  };
}

export async function previewCoupon(
  code: string,
  subtotal: number,
  deliveryFee: number
): Promise<CouponPreview> {
  const c = (code ?? "").trim().toUpperCase().slice(0, 24);
  if (!c) return { ok: false, error: "Enter a coupon code." };
  if (!Number.isFinite(subtotal) || subtotal <= 0 || subtotal > 20000)
    return { ok: false, error: "Order total looks wrong. Try again." };
  if (!Number.isFinite(deliveryFee) || deliveryFee < 0 || deliveryFee > 500)
    return { ok: false, error: "Delivery fee looks wrong. Try again." };

  const ip = await clientIp();
  if (!rateLimit(`coupon-ip:${ip}`, 60, 60 * 60 * 1000)) {
    return { ok: false, error: "Too many coupon attempts. Try again later." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please log in to use a coupon." };

  const { data, error } = await supabase.rpc("coupon_preview", {
    p_code: c,
    p_subtotal: Math.floor(subtotal),
    p_delivery_fee: Math.floor(deliveryFee),
  });

  if (error) return { ok: false, error: couponErrorMessage(error.message) };

  const j = data as {
    code: string;
    description: string;
    discount_inr: number;
    delivery_discount_inr: number;
    delivery_fee: number;
    grand_total: number;
  } | null;
  if (!j) return { ok: false, error: "Could not apply this coupon." };

  return {
    ok: true,
    code: j.code,
    description: j.description,
    discount: j.discount_inr,
    deliveryDiscount: j.delivery_discount_inr,
    deliveryFee: j.delivery_fee,
    grandTotal: j.grand_total,
  };
}

function couponErrorMessage(message: string): string {
  if (/coupon_not_found/i.test(message)) return "Coupon code not found.";
  if (/coupon_inactive/i.test(message)) return "This coupon is paused.";
  if (/coupon_expired/i.test(message)) return "This coupon has expired.";
  if (/coupon_min_order/i.test(message))
    return "Your order is below this coupon's minimum value.";
  if (/coupon_exhausted/i.test(message))
    return "This coupon has been fully redeemed.";
  if (/coupon_user_limit/i.test(message))
    return "You have already used this coupon.";
  if (/coupon_no_effect/i.test(message))
    return "This coupon does not change anything on this order.";
  if (/not_authenticated/i.test(message))
    return "Please log in to use a coupon.";
  if (/bad_total|bad_fee/i.test(message))
    return "Order total looks wrong. Try again.";
  if (/PGRST202|42883|does not exist/i.test(message))
    return "Coupons are unavailable — the database needs the latest update.";
  return "Could not apply this coupon.";
}

function rpcErrorMessage(message: string): string {
  if (/coupon_/i.test(message)) return couponErrorMessage(message);
  if (/rate_limited/i.test(message))
    return "Too many orders from this number. Try again later.";
  if (/item_unavailable/i.test(message))
    return "One of those dishes just went unavailable. Review your cart and retry.";
  if (/bad_addons/i.test(message))
    return "An add-on just changed. Review your cart and retry.";
  if (/item_not_found|bad_items|bad_qty/i.test(message))
    return "Some items changed. Please review your cart.";
  if (/bad_total|bad_fee/i.test(message))
    return "Order total looks wrong. Please review your cart.";
  if (/bad_name|bad_phone|bad_address|bad_payment/i.test(message))
    return "Please check your name, phone, address and payment method.";
  if (/not_authenticated/i.test(message))
    return "Please log in to place your order.";
  if (/not_allowed/i.test(message))
    return "Not allowed.";
  if (/PGRST202|42883|does not exist/i.test(message))
    return "Checkout is unavailable — the database needs the latest update.";
  return "Could not place the order. Try again.";
}

export async function placeOrder(
  input: PlaceOrderInput
): Promise<PlaceOrderResult> {
  if (input.website && input.website.trim().length > 0) {
    return {
      ok: true,
      orderId: "00000000-0000-0000-0000-000000000000",
      total: 0,
      discount: 0,
      deliveryFee: 0,
      grandTotal: 0,
      distanceKm: null,
      couponCode: null,
    };
  }
  if (
    typeof input.renderedAt === "number" &&
    Number.isFinite(input.renderedAt) &&
    Date.now() - input.renderedAt < 2000
  ) {
    return { ok: false, error: "That was too fast — please review and try again." };
  }

  const ip = await clientIp();
  if (!rateLimit(`order-ip:${ip}`, 30, 60 * 60 * 1000)) {
    return { ok: false, error: "Too many orders. Please try again later." };
  }

  const name = clean(input.name ?? "", 80);
  const phone = (input.phone ?? "").replace(/[\s-]/g, "");
  const address = clean(input.address ?? "", 500);
  const payment = input.payment === "upi" ? "upi" : "cod";
  const lines = (input.lines ?? [])
    .filter((l) => typeof l.id === "string" && Number.isFinite(l.qty))
    .map((l) => ({
      id: l.id,
      qty: Math.floor(l.qty),
      addons: [
        ...new Set(
          (Array.isArray(l.addons) ? l.addons : [])
            .filter((a): a is string => typeof a === "string")
            .map((a) => a.trim().slice(0, 60))
            .filter(Boolean)
        ),
      ].sort(),
    }))
    .filter((l) => l.qty >= 1 && l.qty <= 20 && l.addons.length <= 4)
    .slice(0, 10);

  if (!input.agreed)
    return { ok: false, error: "Please accept the Terms to order." };
  if (name.length < 2) return { ok: false, error: "Please enter your name." };
  if (!/^[6-9][0-9]{9}$/.test(phone))
    return { ok: false, error: "Enter a valid 10-digit mobile number." };
  if (address.length < 10)
    return { ok: false, error: "Please enter your full delivery address." };
  if (lines.length === 0) return { ok: false, error: "Your cart is empty." };

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please log in to place your order." };

  if (!(await verifyCaptcha(input.captcha, ip, CAPTCHA_ACTION)))
    return { ok: false, error: "Captcha check failed. Tick the box and retry." };

  const cfg = await loadZone();

  const site = await getSiteSettings().catch(() => null);
  if (site && !site.acceptingOrders) {
    return {
      ok: false,
      error: site.closedNote
        ? `We are not taking orders right now — ${site.closedNote}`
        : "We are not taking orders right now. Please check back soon.",
    };
  }

  const uniqueIds = [...new Set(lines.map((l) => l.id))];
  const { data: menu, error: menuError } = await supabase
    .from("menu_items")
    .select("id,name,price_inr,is_available,add_ons")
    .in("id", uniqueIds);

  if (menuError || !menu || menu.length !== uniqueIds.length)
    return { ok: false, error: "Some items changed. Please review your cart." };

  for (const m of menu) {
    if (!m.is_available)
      return {
        ok: false,
        error: `${m.name} is not available right now. Remove it and retry.`,
      };
  }

  const priced = (l: { id: string; addons: string[] }) => {
    const m = menu.find((x) => x.id === l.id)!;
    const known = (m.add_ons ?? []) as { id: string; name: string; price: number }[];
    if (!l.addons.every((a) => known.some((k) => k.id === a)))
      return null;
    return m.price_inr + l.addons.reduce((n, a) => n + (known.find((k) => k.id === a)?.price ?? 0), 0);
  };

  for (const l of lines) {
    if (priced(l) === null)
      return {
        ok: false,
        error: "An add-on just changed. Review your cart and retry.",
      };
  }

  const items = lines.map((l) => ({
    menu_item_id: l.id,
    qty: l.qty,
    addons: l.addons,
  }));
  const total = lines.reduce((n, l) => n + l.qty * priced(l)!, 0);
  if (total <= 0 || total > 20000)
    return { ok: false, error: "Order total looks wrong. Try again." };

  const delivery = await resolveDelivery(address, cfg, {
    lat: input.lat,
    lng: input.lng,
  });
  if (!delivery.ok) return { ok: false, error: delivery.error };

  const deliveryFee = total >= cfg.freeAt ? 0 : delivery.fee;

  const { data: placed, error: orderError } = await supabase.rpc("place_order", {
    p_name: name,
    p_phone: phone,
    p_address: address,
    p_payment: payment,
    p_delivery_fee: deliveryFee,
    p_distance_km: delivery.distanceKm,
    p_items: items,
    p_coupon_code: input.coupon?.trim().toUpperCase() || null,
  });

  const order = placed as {
    order_id: string;
    subtotal: number;
    discount: number;
    delivery_fee: number;
    grand_total: number;
    coupon_code: string | null;
  } | null;

  if (orderError || !order?.order_id)
    return { ok: false, error: rpcErrorMessage(orderError?.message ?? "") };

  return {
    ok: true,
    orderId: order.order_id,
    total: order.subtotal,
    discount: order.discount,
    deliveryFee: order.delivery_fee,
    grandTotal: order.grand_total,
    distanceKm: delivery.distanceKm,
    couponCode: order.coupon_code,
  };
}
