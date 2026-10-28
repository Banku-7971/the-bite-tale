import KotClient from "./KotClient";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Kitchen Tickets — Admin" };

type KotItem = { item_name: string; qty: number; unit_price_inr: number; notes: string | null };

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
      notes: typeof it.notes === "string" && it.notes.trim() !== "" ? it.notes : null,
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
    order_type: o.order_type ?? "delivery",
    table_label: typeof o.table_label === "string" ? o.table_label : null,
    token_no: typeof o.token_no === "number" && o.token_no > 0 ? o.token_no : null,
    items: itemsMap.get(o.id) ?? [],
  }));

  return <KotClient orders={list} />;
}
