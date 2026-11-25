"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getAdminUser } from "@/lib/admin";

type Result = { ok: boolean; error?: string };

export type CouponKind = "percent" | "flat" | "delivery";
export type DeliveryMode = "cap39" | "base_free" | "full";

export type CouponRow = {
  id: string;
  code: string;
  description: string;
  kind: CouponKind;
  percent_off: number | null;
  amount_off: number | null;
  max_discount_inr: number | null;
  delivery_mode: DeliveryMode | null;
  min_order_inr: number;
  max_uses: number | null;
  per_user_limit: number | null;
  expires_at: string | null;
  is_active: boolean;
  used_count: number;
  created_at: string;
};

const CODE_RE = /^[A-Z0-9][A-Z0-9_-]{2,23}$/;
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomCode(): string {
  let out = "BITE";
  for (let i = 0; i < 6; i++) {
    out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return out;
}

function optionalInt(
  raw: FormDataEntryValue | null,
  min: number,
  max: number
): number | null | "bad" {
  const s = String(raw ?? "").trim();
  if (!s) return null;
  const n = Number(s);
  if (!Number.isInteger(n) || n < min || n > max) return "bad";
  return n;
}

function parseIstDateTime(raw: string): string | null | "bad" {
  const s = raw.trim();
  if (!s) return null;
  const withSeconds = s.length === 16 ? `${s}:00` : s;
  const d = new Date(`${withSeconds}+05:30`);
  if (Number.isNaN(d.getTime())) return "bad";
  if (d.getTime() <= Date.now()) return "bad";
  return d.toISOString();
}

function describe(
  kind: CouponKind,
  percent: number | null,
  amount: number | null,
  maxDiscount: number | null,
  deliveryMode: DeliveryMode | null
): string {
  if (kind === "percent") {
    return `${percent}% off${maxDiscount ? ` up to ₹${maxDiscount}` : ""}`;
  }
  if (kind === "flat") return `₹${amount} off`;
  if (deliveryMode === "cap39") return "Delivery capped at ₹39 — per-km free";
  if (deliveryMode === "base_free") return "₹39 off delivery — ₹8/km after 2 km";
  return "Full delivery free";
}

export async function listCoupons(): Promise<{
  coupons: CouponRow[];
  error?: string;
}> {
  if (!(await getAdminUser())) return { coupons: [], error: "Not allowed." };

  const supabase = await createClient();
  const { data: coupons, error } = await supabase
    .from("coupons")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) return { coupons: [], error: "Could not load coupons." };

  const { data: redemptions } = await supabase
    .from("coupon_redemptions")
    .select("coupon_id,order_id");

  const rows = redemptions ?? [];
  const orderIds = [...new Set(rows.map((r) => r.order_id))];
  let liveOrders = new Set<string>();

  if (orderIds.length > 0) {
    const { data: orders } = await supabase
      .from("orders")
      .select("id,status")
      .in("id", orderIds);
    liveOrders = new Set(
      (orders ?? []).filter((o) => o.status !== "cancelled").map((o) => o.id)
    );
  }

  const used = new Map<string, number>();
  for (const r of rows) {
    if (!liveOrders.has(r.order_id)) continue;
    used.set(r.coupon_id, (used.get(r.coupon_id) ?? 0) + 1);
  }

  return {
    coupons: (coupons ?? []).map((c) => ({
      ...c,
      used_count: used.get(c.id) ?? 0,
    })) as CouponRow[],
  };
}

export async function createCoupon(
  formData: FormData
): Promise<Result & { code?: string }> {
  const admin = await getAdminUser();
  if (!admin) return { ok: false, error: "Not allowed." };

  const rawCode = String(formData.get("code") ?? "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
  const code = rawCode || randomCode();
  if (!CODE_RE.test(code)) {
    return {
      ok: false,
      error: "Code must be 3–24 characters: A–Z, 0–9, dash or underscore.",
    };
  }

  const kind = String(formData.get("kind") ?? "") as CouponKind;
  if (!["percent", "flat", "delivery"].includes(kind)) {
    return { ok: false, error: "Pick a discount type." };
  }

  const percent = optionalInt(formData.get("percent_off"), 1, 100);
  const amount = optionalInt(formData.get("amount_off"), 1, 10000);
  const maxDiscount = optionalInt(formData.get("max_discount_inr"), 1, 10000);
  const minOrder = optionalInt(formData.get("min_order_inr"), 0, 20000);
  const maxUses = optionalInt(formData.get("max_uses"), 1, 100000);
  const perUser = optionalInt(formData.get("per_user_limit"), 1, 1000);
  const deliveryMode = String(
    formData.get("delivery_mode") ?? ""
  ) as DeliveryMode;

  if (percent === "bad") return { ok: false, error: "Percent must be 1–100." };
  if (amount === "bad") return { ok: false, error: "Amount must be ₹1–₹10,000." };
  if (maxDiscount === "bad")
    return { ok: false, error: "Max discount must be ₹1–₹10,000." };
  if (minOrder === "bad")
    return { ok: false, error: "Minimum order must be ₹0–₹20,000." };
  if (maxUses === "bad")
    return { ok: false, error: "Total uses must be 1–1,00,000." };
  if (perUser === "bad")
    return { ok: false, error: "Per-user limit must be 1–1,000." };

  if (kind === "percent" && percent === null)
    return { ok: false, error: "Enter the percent discount." };
  if (kind === "flat" && amount === null)
    return { ok: false, error: "Enter the flat ₹ discount." };
  if (
    kind === "delivery" &&
    !["cap39", "base_free", "full"].includes(deliveryMode)
  ) {
    return { ok: false, error: "Pick a delivery coupon type." };
  }

  const expiresRaw = String(formData.get("expires_at") ?? "");
  const expiresAt = parseIstDateTime(expiresRaw);
  if (expiresAt === "bad") {
    return { ok: false, error: "Expiry must be a future date and time." };
  }

  const isActive = String(formData.get("is_active") ?? "true") === "true";

  const supabase = await createClient();
  const { error } = await supabase.from("coupons").insert({
    code,
    description: describe(
      kind,
      kind === "percent" ? percent : null,
      kind === "flat" ? amount : null,
      kind === "percent" ? maxDiscount : null,
      kind === "delivery" ? deliveryMode : null
    ),
    kind,
    percent_off: kind === "percent" ? percent : null,
    amount_off: kind === "flat" ? amount : null,
    max_discount_inr: kind === "percent" ? maxDiscount : null,
    delivery_mode: kind === "delivery" ? deliveryMode : null,
    min_order_inr: minOrder ?? 0,
    max_uses: maxUses,
    per_user_limit: perUser,
    expires_at: expiresAt,
    is_active: isActive,
    created_by: admin.id,
  });

  if (error) {
    if (error.code === "23505") {
      return { ok: false, error: "That code already exists — try another." };
    }
    return { ok: false, error: "Could not create coupon." };
  }

  revalidatePath("/admin67/coupons");
  return { ok: true, code };
}

export async function toggleCoupon(
  id: string,
  active: boolean
): Promise<Result> {
  if (!(await getAdminUser())) return { ok: false, error: "Not allowed." };
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: "Bad id." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("coupons")
    .update({ is_active: active, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) return { ok: false, error: "Could not update coupon." };
  revalidatePath("/admin67/coupons");
  return { ok: true };
}

export async function deleteCoupon(id: string): Promise<Result> {
  if (!(await getAdminUser())) return { ok: false, error: "Not allowed." };
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, error: "Bad id." };

  const supabase = await createClient();

  const { count } = await supabase
    .from("coupon_redemptions")
    .select("id", { count: "exact", head: true })
    .eq("coupon_id", id);

  if ((count ?? 0) > 0) {
    return {
      ok: false,
      error: `This coupon has ${count} redemption${
        count === 1 ? "" : "s"
      }. Pause it instead of deleting.`,
    };
  }

  const { error } = await supabase.from("coupons").delete().eq("id", id);

  if (error) {
    if (error.code === "23503") {
      return {
        ok: false,
        error: "This coupon is linked to orders. Pause it instead.",
      };
    }
    return { ok: false, error: "Could not delete coupon." };
  }

  revalidatePath("/admin67/coupons");
  return { ok: true };
}
