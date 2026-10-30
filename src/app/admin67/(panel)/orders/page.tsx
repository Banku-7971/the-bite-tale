import Link from "next/link";
import { Plus } from "lucide-react";
import OrdersClient, { type AdminOrder } from "./OrdersClient";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Orders â€” Admin" };

export default async function AdminOrdersPage() {
  const supabase = await createClient();
  const [{ data: orders }, { data: items }] = await Promise.all([
    supabase
      .from("orders")
      .select("*, payment_status")
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.from("order_items").select("*").limit(1500),
  ]);

  const byOrder = new Map<string, AdminOrder["items"]>();
  for (const it of items ?? []) {
    const arr = byOrder.get(it.order_id) ?? [];
    arr.push({
      item_name: it.item_name,
      qty: it.qty,
      unit_price_inr: it.unit_price_inr,
    });
    byOrder.set(it.order_id, arr);
  }

  const list: AdminOrder[] = (orders ?? []).map((o) => ({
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
    items: byOrder.get(o.id) ?? [],
  }));

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-black">Orders</h1>
          <p className="mt-1 text-sm text-sand/85">
            {list.length} orders Â· statuses update instantly for the kitchen.
          </p>
        </div>
        <Link
          href="/admin67/orders/new"
          className="flex items-center gap-1.5 rounded-full bg-gold px-5 py-2.5 text-sm font-bold text-[#221809] shadow-lg shadow-gold/25 transition hover:brightness-110"
        >
          <Plus className="h-4 w-4" strokeWidth={3} /> Manual order
        </Link>
      </div>
      <div className="mt-6">
        <OrdersClient orders={list} />
      </div>
    </div>
  );
}
