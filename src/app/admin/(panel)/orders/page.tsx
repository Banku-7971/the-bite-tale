import OrdersClient, { type AdminOrder } from "./OrdersClient";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Orders — Admin" };

export default async function AdminOrdersPage() {
  const supabase = await createClient();
  const [{ data: orders }, { data: items }] = await Promise.all([
    supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(300),
    supabase.from("order_items").select("*").limit(2000),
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
    payment_method: o.payment_method,
    status: o.status,
    created_at: o.created_at,
    items: byOrder.get(o.id) ?? [],
  }));

  return (
    <div>
      <h1 className="font-display text-3xl font-black">Orders</h1>
      <p className="mt-1 text-sm text-sand/60">
        {list.length} orders · statuses update instantly for the kitchen.
      </p>
      <div className="mt-6">
        <OrdersClient orders={list} />
      </div>
    </div>
  );
}
