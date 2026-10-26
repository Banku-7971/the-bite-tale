import KotClient from "./KotClient";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Kitchen Tickets — Admin" };

type KotItem = { item_name: string; qty: number; unit_price_inr: number };

export default async function KotPage() {
  const supabase = await createClient();
  const [{ data: orders }, { data: items }] = await Promise.all([
    supabase
      .from("orders")
      .select("*")
      .in("status", ["placed", "preparing"])
      .order("created_at", { ascending: true }),
    supabase.from("order_items").select("*").limit(1500),
  ]);

  const itemsMap = new Map<string, KotItem[]>();
  for (const it of items ?? []) {
    const arr = itemsMap.get(it.order_id) ?? [];
    arr.push({
      item_name: it.item_name,
      qty: it.qty,
      unit_price_inr: it.unit_price_inr,
    });
    itemsMap.set(it.order_id, arr);
  }

  const list = (orders ?? []).map((o) => ({
    id: o.id,
    customer_name: o.customer_name,
    customer_phone: o.customer_phone,
    address: o.address,
    total_inr: o.total_inr,
    delivery_fee: typeof o.delivery_fee === "number" ? o.delivery_fee : 0,
    payment_method: o.payment_method,
    payment_status: o.payment_status ?? "pending",
    status: o.status,
    created_at: o.created_at,
    distance_km: typeof o.distance_km === "number" ? o.distance_km : null,
    items: itemsMap.get(o.id) ?? [],
  }));

  return (
    <div>
      <h1 className="font-display text-3xl font-black text-gold">
        Kitchen tickets
      </h1>
      <p className="mt-1 text-sm text-sand/60">
        Orders waiting to cook. Mark them “preparing” when you start, then
        “out_for_delivery” when they leave.
      </p>
      <div className="mt-6">
        <KotClient orders={list} />
      </div>
    </div>
  );
}
