"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getAdminUser } from "@/lib/admin";
import { quoteDelivery } from "@/lib/distance";
import { loadZone } from "@/lib/zone";

const STATUSES = [
  "placed",
  "preparing",
  "out_for_delivery",
  "delivered",
  "cancelled",
] as const;

type Status = (typeof STATUSES)[number];

/**
 * Allowed status moves. Forward progress, cancelling a live order,
 * re-opening a cancelled order and correcting a mistake (delivering late)
 * are all allowed. Jumping a cancelled order straight to "delivered" is not.
 */
const TRANSITIONS: Record<Status, Status[]> = {
  placed: ["preparing", "cancelled"],
  preparing: ["out_for_delivery", "placed", "cancelled"],
  out_for_delivery: ["delivered", "preparing", "cancelled"],
  delivered: ["out_for_delivery", "cancelled"],
  cancelled: ["placed"],
};

function isStatus(v: string): v is Status {
  return (STATUSES as readonly string[]).includes(v);
}

export async function updateOrderStatus(
  orderId: string,
  status: string
): Promise<{ ok: boolean; error?: string }> {
  if (!(await getAdminUser())) return { ok: false, error: "Not allowed." };
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId)
  )
    return { ok: false, error: "Bad order id." };
  if (!isStatus(status)) return { ok: false, error: "Bad status." };

  const supabase = await createClient();

  // Read the current status so we can enforce the transition rules.
  const { data: current } = await supabase
    .from("orders")
    .select("status")
    .eq("id", orderId)
    .maybeSingle();
  if (!current) return { ok: false, error: "Order not found." };

  const from = current.status as Status;
  if (!isStatus(from)) return { ok: false, error: "Order has a bad status." };
  if (from !== status && !TRANSITIONS[from].includes(status)) {
    return {
      ok: false,
      error: `Cannot move an order from "${from.replaceAll("_", " ")}" to "${status.replaceAll("_", " ")}".`,
    };
  }

  const { error } = await supabase
    .from("orders")
    .update({ status })
    .eq("id", orderId);

  if (error) return { ok: false, error: "Update failed. Try again." };
  revalidatePath("/admin67/orders");
  revalidatePath("/admin67");
  return { ok: true };
}

export type PaymentStatus = "pending" | "paid" | "unpaid";

const PAYMENT_STATUSES: PaymentStatus[] = ["pending", "paid", "unpaid"];

function isPaymentStatus(v: string): v is PaymentStatus {
  return PAYMENT_STATUSES.includes(v as PaymentStatus);
}

/** Mark an order as paid / unpaid / pending (cash collected, UPI verified…). */
export async function updateOrderPaymentStatus(
  orderId: string,
  paymentStatus: string
): Promise<{ ok: boolean; error?: string }> {
  if (!(await getAdminUser())) return { ok: false, error: "Not allowed." };
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId)
  )
    return { ok: false, error: "Bad order id." };
  if (!isPaymentStatus(paymentStatus))
    return { ok: false, error: "Bad payment status." };

  const supabase = await createClient();

  const { data: current } = await supabase
    .from("orders")
    .select("payment_status")
    .eq("id", orderId)
    .maybeSingle();
  if (!current) return { ok: false, error: "Order not found." };

  const { error } = await supabase
    .from("orders")
    .update({ payment_status: paymentStatus as any })
    .eq("id", orderId);

  if (error) return { ok: false, error: "Update failed. Try again." };
  revalidatePath("/admin67/orders");
  revalidatePath("/admin67");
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

  for (const m of menu) {
    if (!m.is_available)
      return { ok: false, error: `${m.name} is currently hidden.` };
  }

  const items = lines.map((l) => ({
    menu_item_id: l.id,
    qty: l.qty,
  }));
  const total = items.reduce((n, i) => {
    const m = menu.find((x) => x.id === i.menu_item_id)!;
    return n + i.qty * m.price_inr;
  }, 0);
  if (total <= 0 || total > 50000)
    return { ok: false, error: "Order total looks wrong." };

  // Fee from live zone pricing (flat base fee when distance unknown).
  const cfg = await loadZone();
  let deliveryFee = cfg.baseFee;
  if (distKm !== null) {
    const q = quoteDelivery(distKm, cfg);
    if (q.ok) deliveryFee = q.fee;
  }

  // Atomic insert (order + line items) through the admin-only RPC.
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
      p_order_type: "delivery",
      p_discount_inr: 0,
      p_charges_inr: 0,
      p_table_label: null,
      p_payment_status: "pending",
    }
  );

  if (orderError || !orderId) {
    const msg = orderError?.message ?? "";
    if (/PGRST202|42883|does not exist/i.test(msg))
      return {
        ok: false,
        error: "Database needs the latest update — run supabase/bills67.sql.",
      };
    return { ok: false, error: "Could not save the order." };
  }

  revalidatePath("/admin67/orders");
  revalidatePath("/admin67");
  return { ok: true, orderId: orderId as string };
}
