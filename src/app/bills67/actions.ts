"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getAdminUser } from "@/lib/admin";
import { quoteDelivery } from "@/lib/distance";
import { loadZone } from "@/lib/zone";

// ── helpers ──────────────────────────────────────────────────────────────────

function toInt(v: unknown): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.round(n) : null;
}

function clampInt(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PHONE_RE = /^[6-9][0-9]{9}$/;

function normalizePhone(phone: string): string {
  return (phone ?? "").replace(/[\s-]/g, "");
}

function cleanNote(note: unknown): string {
  return typeof note === "string" ? note.trim().replace(/\s+/g, " ").slice(0, 120) : "";
}

function istDayRange(dateISO: string): { startISO: string; endISO: string } {
  const d = new Date(`${dateISO}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return {
    startISO: `${dateISO}T00:00:00+05:30`,
    endISO: `${d.toISOString().slice(0, 10)}T00:00:00+05:30`,
  };
}

// ── Save & print bill (the POS "charge" button) ─────────────────────────────

export type PosLine = { id: string; qty: number; addons: string[]; note: string };

export type PosBillInput = {
  name: string;
  phone: string;
  address: string;
  payment: string; // cod | upi
  orderType: string; // dine_in | delivery | pickup
  tableLabel: string;
  distanceKm: string;
  feeOverride: string; // "" = auto-quote
  discountMode: string; // flat | pct
  discountValue: string;
  charges: string;
  redeemPoints: string; // loyalty: 1 pt = ₹1
  isPaid: boolean;
  lines: PosLine[];
};

function errFor(msg: string): string {
  if (/bad_table/i.test(msg)) return "Pick a table for this dine-in bill.";
  if (/bad_address/i.test(msg)) return "Enter the full delivery address (min 10 characters).";
  if (/bad_discount/i.test(msg)) return "Discount + points can't cover the whole bill.";
  if (/bad_points/i.test(msg)) return "Not enough loyalty points on this mobile number.";
  if (/bad_charges/i.test(msg)) return "Packing/service charge must be between ₹0 and ₹500.";
  if (/item_unavailable/i.test(msg)) return "An item just became unavailable. Review the cart.";
  if (/item_not_found|bad_qty|bad_items/i.test(msg)) return "An item changed. Refresh the POS and retry.";
  if (/not_allowed/i.test(msg)) return "Not allowed.";
  if (/PGRST202|42883|does not exist/i.test(msg))
    return "Database needs the POS update — run supabase/bills67.sql.";
  return "Could not save the bill. Try again.";
}

export async function posSaveBill(
  input: PosBillInput
): Promise<{ ok: boolean; orderId?: string; error?: string }> {
  const user = await getAdminUser();
  if (!user) return { ok: false, error: "Not allowed." };

  const clean = (s: string, max: number) =>
    (s ?? "").trim().replace(/\s+/g, " ").slice(0, max);
  const name = clean(input.name, 80);
  const phone = normalizePhone(input.phone);
  const address = clean(input.address, 500);
  const payment = input.payment === "upi" ? "upi" : "cod";
  const orderType = ["dine_in", "delivery", "pickup"].includes(input.orderType)
    ? input.orderType
    : "delivery";

  if (name.length < 2) return { ok: false, error: "Customer name too short." };
  if (!PHONE_RE.test(phone))
    return { ok: false, error: "Enter a valid 10-digit mobile number." };
  if (orderType === "delivery" && address.length < 10)
    return { ok: false, error: "Enter the full delivery address (min 10 characters)." };

  // Cart lines: ids + notes only — the DB re-prices everything.
  const lines = (input.lines ?? [])
    .filter((l) => typeof l?.id === "string")
    .map((l) => ({
      id: l.id,
      qty: clampInt(toInt(l.qty) ?? 0, 1, 20),
      addons: [
        ...new Set(
          (Array.isArray(l.addons) ? l.addons : [])
            .filter((a): a is string => typeof a === "string")
            .map((a) => a.trim().slice(0, 60))
            .filter(Boolean)
        ),
      ].sort(),
      note: cleanNote(l.note),
    }))
    .filter((l) => l.qty >= 1 && l.addons.length <= 4)
    .slice(0, 15);

  if (lines.length === 0) return { ok: false, error: "Add at least one dish." };

  const supabase = await createClient();

  // Authoritative prices — same as customer checkout.
  const uniqueIds = [...new Set(lines.map((l) => l.id))];
  const { data: menu, error: menuError } = await supabase
    .from("menu_items")
    .select("id,name,price_inr,is_available,add_ons")
    .in("id", uniqueIds);
  if (menuError || !menu || menu.length !== uniqueIds.length)
    return { ok: false, error: "Menu changed. Refresh the POS and retry." };
  for (const m of menu) {
    if (!m.is_available)
      return { ok: false, error: `${m.name} is not available right now.` };
  }
  for (const l of lines) {
    const m = menu.find((x) => x.id === l.id)!;
    const known = (m.add_ons ?? []) as { id: string }[];
    if (!l.addons.every((a) => known.some((k) => k.id === a)))
      return { ok: false, error: "An add-on changed. Remove it and retry." };
  }

  const subtotal = lines.reduce((n, l) => {
    const m = menu.find((x) => x.id === l.id)!;
    const known = (m.add_ons ?? []) as { id: string; price: number }[];
    const unit =
      m.price_inr + l.addons.reduce((s, a) => s + (known.find((k) => k.id === a)?.price ?? 0), 0);
    return n + unit * l.qty;
  }, 0);
  if (subtotal <= 0 || subtotal > 50000)
    return { ok: false, error: "Bill total looks wrong." };

  // Discount — flat or percent, clamped by the server (never covers the bill).
  let discount = 0;
  const dv = toInt(input.discountValue) ?? 0;
  if (input.discountMode === "pct") {
    const pct = clampInt(dv, 0, 100);
    discount = Math.round((subtotal * pct) / 100);
  } else {
    discount = clampInt(dv, 0, 10000);
  }

  // Loyalty redemption: 1 pt = ₹1. The RPC re-validates the balance; we
  // pre-check so the staff sees a friendly message.
  let redeem = 0;
  const rv = toInt(input.redeemPoints) ?? 0;
  if (rv > 0) {
    redeem = clampInt(rv, 0, 10000);
    const { data: wallet } = await supabase
      .from("customer_wallet")
      .select("points")
      .eq("phone", phone)
      .maybeSingle();
    const balance = typeof wallet?.points === "number" ? wallet.points : 0;
    if (balance < redeem)
      return { ok: false, error: `Only ${balance} loyalty points on this number.` };
  }

  discount = Math.min(discount, Math.max(0, subtotal - 1));
  if (discount + redeem >= subtotal)
    return { ok: false, error: "Discount + points can't cover the whole bill." };

  const charges = clampInt(toInt(input.charges) ?? 0, 0, 500);

  // Delivery fee: staff override (clamped) or the live zone quote.
  let deliveryFee = 0;
  let distKm: number | null = null;
  if (orderType === "delivery") {
    const distRaw = (input.distanceKm ?? "").trim();
    if (distRaw !== "") {
      const d = Number(distRaw);
      if (!Number.isFinite(d) || d < 0 || d > 100)
        return { ok: false, error: "Distance must be between 0 and 100 km." };
      distKm = Math.round(d * 10) / 10;
    }
    const override = (input.feeOverride ?? "").trim();
    if (override !== "") {
      const f = toInt(override);
      if (f === null || f < 0 || f > 500)
        return { ok: false, error: "Delivery fee must be between ₹0 and ₹500." };
      deliveryFee = f;
    } else {
      const cfg = await loadZone();
      const q = quoteDelivery(distKm, cfg);
      if (!q.ok) return { ok: false, error: "Address is outside the delivery zone." };
      deliveryFee = q.fee;
    }
  }

  // Dine-in: table must exist and be free.
  let tableLabel: string | null = null;
  if (orderType === "dine_in") {
    tableLabel = clean(input.tableLabel, 20);
    if (!tableLabel) return { ok: false, error: "Pick a table for this dine-in bill." };
    const { data: tbl } = await supabase
      .from("dine_tables")
      .select("label")
      .eq("label", tableLabel)
      .maybeSingle();
    if (!tbl) return { ok: false, error: `Table "${tableLabel}" doesn't exist — add it under Dine-in tables.` };
    const { data: busy } = await supabase
      .from("orders")
      .select("id")
      .eq("order_type", "dine_in")
      .eq("table_label", tableLabel)
      .neq("status", "cancelled")
      .neq("payment_status", "paid")
      .limit(1);
    if (busy && busy.length > 0)
      return { ok: false, error: `Table ${tableLabel} already has an open bill — settle it first.` };
  }

  const items = lines.map((l) => ({
    menu_item_id: l.id,
    qty: l.qty,
    addons: l.addons,
    ...(l.note ? { note: l.note } : {}),
  }));

  const { data: orderId, error: orderError } = await supabase.rpc(
    "place_manual_order",
    {
      p_name: name,
      p_phone: phone,
      p_address: address,
      p_payment: payment,
      p_delivery_fee: deliveryFee,
      p_distance_km: distKm,
      p_items: items,
      p_order_type: orderType,
      p_discount_inr: discount,
      p_charges_inr: charges,
      p_table_label: tableLabel,
      p_payment_status: input.isPaid ? "paid" : "pending",
      p_redeem_points: redeem,
    }
  );

  if (orderError || !orderId) return { ok: false, error: errFor(orderError?.message ?? "") };

  revalidatePath("/bills67/bills");
  revalidatePath("/bills67/tables");
  revalidatePath("/admin67/orders");
  revalidatePath("/admin67/kot");
  revalidatePath("/admin67");
  return { ok: true, orderId: orderId as string };
}

// ── Loyalty balance lookup (fired when staff tabs out of the phone box) ──────

export async function getWalletPoints(
  phone: string
): Promise<{ ok: boolean; points?: number; error?: string }> {
  const user = await getAdminUser();
  if (!user) return { ok: false, error: "Not allowed." };
  const p = normalizePhone(phone);
  if (!PHONE_RE.test(p)) return { ok: true, points: 0 };
  const supabase = await createClient();
  const { data } = await supabase
    .from("customer_wallet")
    .select("points")
    .eq("phone", p)
    .maybeSingle();
  return { ok: true, points: typeof data?.points === "number" ? data.points : 0 };
}

// ── Hold / park a bill (save the cart, settle later) ────────────────────────

export type ParkLine = {
  id: string;
  name: string;
  unit: number;
  qty: number;
  addons: { id: string; name: string; price: number }[];
  note: string;
};

export type ParkInput = {
  orderType: string;
  tableLabel: string;
  name: string;
  phone: string;
  address: string;
  lines: ParkLine[];
};

export async function parkBill(
  input: ParkInput
): Promise<{ ok: boolean; error?: string }> {
  const user = await getAdminUser();
  if (!user) return { ok: false, error: "Not allowed." };

  const orderType = ["dine_in", "delivery", "pickup"].includes(input.orderType)
    ? input.orderType
    : "delivery";
  const tableLabel = (input.tableLabel ?? "").trim().slice(0, 20);
  if (orderType === "dine_in" && !tableLabel)
    return { ok: false, error: "Pick a table before holding a dine-in bill." };

  const lines = (input.lines ?? [])
    .filter((l) => typeof l?.id === "string")
    .map((l) => ({
      id: l.id,
      name: (l.name ?? "").toString().slice(0, 120),
      unit: clampInt(toInt(l.unit) ?? 0, 0, 5000),
      qty: clampInt(toInt(l.qty) ?? 1, 1, 20),
      addons: (Array.isArray(l.addons) ? l.addons : [])
        .filter(
          (a): a is { id: string; name: string; price: number } =>
            typeof a?.id === "string"
        )
        .map((a) => ({
          id: a.id,
          name: (a.name ?? "").toString().slice(0, 80),
          price: clampInt(toInt(a.price) ?? 0, 0, 5000),
        })),
      note: cleanNote(l.note),
    }))
    .slice(0, 15);
  if (lines.length === 0) return { ok: false, error: "Add at least one dish first." };

  const supabase = await createClient();
  const { error } = await supabase.from("parked_bills").insert({
    order_type: orderType,
    table_label: orderType === "dine_in" ? tableLabel : null,
    customer_name: (input.name ?? "").trim().slice(0, 80),
    customer_phone: normalizePhone(input.phone).slice(0, 10),
    address: (input.address ?? "").trim().slice(0, 500),
    lines,
  });
  if (error)
    return /PGRST202|42883|does not exist/i.test(error.message)
      ? { ok: false, error: "Database needs the POS update — run supabase/bills67.sql." }
      : { ok: false, error: "Could not hold the bill. Try again." };

  revalidatePath("/bills67");
  revalidatePath("/bills67/tables");
  return { ok: true };
}

export async function deleteHeld(id: string): Promise<{ ok: boolean; error?: string }> {
  const user = await getAdminUser();
  if (!user) return { ok: false, error: "Not allowed." };
  if (!UUID_RE.test(id)) return { ok: false, error: "Bad held bill id." };
  const supabase = await createClient();
  const { error } = await supabase.from("parked_bills").delete().eq("id", id);
  if (error) return { ok: false, error: "Could not discard the held bill." };
  revalidatePath("/bills67");
  revalidatePath("/bills67/tables");
  return { ok: true };
}

// ── Move a dine-in bill to another table ─────────────────────────────────────

export async function transferTable(
  orderId: string,
  newLabel: string
): Promise<{ ok: boolean; error?: string }> {
  const user = await getAdminUser();
  if (!user) return { ok: false, error: "Not allowed." };
  if (!UUID_RE.test(orderId)) return { ok: false, error: "Bad bill id." };
  const label = (newLabel ?? "").trim().slice(0, 20);
  if (!label) return { ok: false, error: "Pick the destination table." };

  const supabase = await createClient();
  const { data: order } = await supabase
    .from("orders")
    .select("order_type,table_label,status,payment_status")
    .eq("id", orderId)
    .maybeSingle();
  if (!order) return { ok: false, error: "Bill not found." };
  if (order.order_type !== "dine_in")
    return { ok: false, error: "Only dine-in bills can move tables." };
  if (order.status === "cancelled") return { ok: false, error: "This bill is cancelled." };
  if (order.payment_status === "paid") return { ok: false, error: "Settled bills can't move." };
  if (order.table_label === label)
    return { ok: false, error: `Bill is already on ${label}.` };

  const { data: tbl } = await supabase
    .from("dine_tables")
    .select("label")
    .eq("label", label)
    .maybeSingle();
  if (!tbl) return { ok: false, error: `Table "${label}" doesn't exist.` };

  const { data: busy } = await supabase
    .from("orders")
    .select("id")
    .eq("order_type", "dine_in")
    .eq("table_label", label)
    .neq("status", "cancelled")
    .neq("payment_status", "paid")
    .neq("id", orderId)
    .limit(1);
  if (busy && busy.length > 0)
    return { ok: false, error: `Table ${label} already has an open bill.` };

  const { error } = await supabase
    .from("orders")
    .update({ table_label: label })
    .eq("id", orderId);
  if (error) return { ok: false, error: "Could not move the bill. Try again." };

  revalidatePath("/bills67/bills");
  revalidatePath("/bills67/tables");
  revalidatePath("/admin67/kot");
  return { ok: true };
}

// ── Quick availability toggle (86'd an item straight from the POS) ──────────

export async function setItemAvailability(
  itemId: string,
  available: boolean
): Promise<{ ok: boolean; error?: string }> {
  const user = await getAdminUser();
  if (!user) return { ok: false, error: "Not allowed." };
  if (!UUID_RE.test(itemId)) return { ok: false, error: "Bad item id." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("menu_items")
    .update({ is_available: available })
    .eq("id", itemId);
  if (error) return { ok: false, error: "Could not update the dish." };

  revalidatePath("/bills67");
  revalidatePath("/");
  revalidatePath("/admin67/menu");
  return { ok: true };
}

// ── Void (cancel) a bill, with a reason ──────────────────────────────────────

export async function cancelBill(
  orderId: string,
  reason: string
): Promise<{ ok: boolean; error?: string }> {
  const user = await getAdminUser();
  if (!user) return { ok: false, error: "Not allowed." };
  if (!UUID_RE.test(orderId)) return { ok: false, error: "Bad bill id." };
  const why = reason.trim().replace(/\s+/g, " ").slice(0, 200);
  if (why.length < 4) return { ok: false, error: "Write a short reason (min 4 characters)." };

  const supabase = await createClient();
  const { data: cur } = await supabase
    .from("orders")
    .select("status")
    .eq("id", orderId)
    .maybeSingle();
  if (!cur) return { ok: false, error: "Bill not found." };
  if (cur.status === "cancelled") return { ok: false, error: "Already cancelled." };

  const { error } = await supabase
    .from("orders")
    .update({ status: "cancelled", cancel_reason: why })
    .eq("id", orderId);
  if (error) return { ok: false, error: "Could not cancel. Try again." };

  revalidatePath("/bills67/bills");
  revalidatePath("/admin67/orders");
  revalidatePath("/bills67/tables");
  return { ok: true };
}

// ── Dine-in table management ─────────────────────────────────────────────────

export async function createTable(
  label: string,
  seats: number
): Promise<{ ok: boolean; error?: string }> {
  const user = await getAdminUser();
  if (!user) return { ok: false, error: "Not allowed." };
  const l = (label ?? "").trim().slice(0, 20);
  if (l.length < 1) return { ok: false, error: "Give the table a name (e.g. T1)." };
  const s = clampInt(toInt(seats) ?? 2, 1, 30);

  const supabase = await createClient();
  const { error } = await supabase
    .from("dine_tables")
    .insert({ label: l, seats: s, sort_order: 0 });
  if (error)
    return /duplicate|unique/i.test(error.message)
      ? { ok: false, error: `Table "${l}" already exists.` }
      : { ok: false, error: "Could not add the table — run supabase/bills67.sql first." };
  revalidatePath("/bills67/tables");
  revalidatePath("/bills67");
  return { ok: true };
}

export async function updateTable(
  id: string,
  label: string,
  seats: number
): Promise<{ ok: boolean; error?: string }> {
  const user = await getAdminUser();
  if (!user) return { ok: false, error: "Not allowed." };
  if (!UUID_RE.test(id)) return { ok: false, error: "Bad table id." };
  const l = (label ?? "").trim().slice(0, 20);
  if (l.length < 1) return { ok: false, error: "Give the table a name." };
  const s = clampInt(toInt(seats) ?? 2, 1, 30);

  const supabase = await createClient();
  const { error } = await supabase
    .from("dine_tables")
    .update({ label: l, seats: s })
    .eq("id", id);
  if (error)
    return /duplicate|unique/i.test(error.message)
      ? { ok: false, error: `Table "${l}" already exists.` }
      : { ok: false, error: "Could not update the table." };
  revalidatePath("/bills67/tables");
  revalidatePath("/bills67");
  return { ok: true };
}

export async function deleteTable(id: string): Promise<{ ok: boolean; error?: string }> {
  const user = await getAdminUser();
  if (!user) return { ok: false, error: "Not allowed." };
  if (!UUID_RE.test(id)) return { ok: false, error: "Bad table id." };

  const supabase = await createClient();
  const { error } = await supabase.from("dine_tables").delete().eq("id", id);
  if (error) return { ok: false, error: "Could not delete the table." };
  revalidatePath("/bills67/tables");
  revalidatePath("/bills67");
  return { ok: true };
}

// ── Day close (Z-report) ─────────────────────────────────────────────────────

export async function saveDayClose(
  saleDate: string,
  openingFloat: number,
  countedCash: number,
  countedUpi: number,
  note: string
): Promise<{ ok: boolean; error?: string }> {
  const user = await getAdminUser();
  if (!user) return { ok: false, error: "Not allowed." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(saleDate))
    return { ok: false, error: "Pick a valid date." };

  const supabase = await createClient();
  const { startISO, endISO } = istDayRange(saleDate);
  const { data: orders, error: oErr } = await supabase
    .from("orders")
    .select("total_inr,charges_inr,delivery_fee,payment_method")
    .neq("status", "cancelled")
    .gte("created_at", startISO)
    .lt("created_at", endISO);
  if (oErr)
    return { ok: false, error: "Could not read the day's bills — run supabase/bills67.sql first." };

  let expectedCash = 0;
  let expectedUpi = 0;
  for (const o of orders ?? []) {
    const grand =
      Number(o.total_inr) + Number(o.charges_inr ?? 0) + Number(o.delivery_fee ?? 0);
    if (o.payment_method === "upi") expectedUpi += grand;
    else expectedCash += grand;
  }

  const { error } = await supabase.from("day_closes").upsert(
    {
      sale_date: saleDate,
      opening_float: clampInt(toInt(openingFloat) ?? 0, 0, 100000),
      expected_cash: expectedCash,
      expected_upi: expectedUpi,
      counted_cash: clampInt(toInt(countedCash) ?? 0, 0, 100000),
      counted_upi: clampInt(toInt(countedUpi) ?? 0, 0, 100000),
      order_count: (orders ?? []).length,
      note: (note ?? "").trim().slice(0, 500) || null,
      closed_at: new Date().toISOString(),
      closed_by: user.id,
    },
    { onConflict: "sale_date" }
  );
  if (error)
    return { ok: false, error: "Could not save the day close — run supabase/bills67.sql first." };

  revalidatePath("/bills67/day-close");
  return { ok: true };
}
