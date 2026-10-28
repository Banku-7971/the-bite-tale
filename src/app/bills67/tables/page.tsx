import { createClient } from "@/lib/supabase/server";
import TablesClient, { type TableRow } from "./TablesClient";

export const metadata = { title: "Dine-in Tables — POS" };

export default async function TablesPage() {
  const supabase = await createClient();

  const [tblRes, ordersRes, parkedRes] = await Promise.all([
    supabase
      .from("dine_tables")
      .select("id,label,seats,sort_order")
      .order("sort_order")
      .order("label"),
    supabase
      .from("orders")
      .select("id,table_label,customer_name,payment_status,status,total_inr,charges_inr,delivery_fee")
      .eq("order_type", "dine_in")
      .neq("status", "cancelled")
      .neq("payment_status", "paid"),
    supabase
      .from("parked_bills")
      .select("id,table_label")
      .eq("order_type", "dine_in"),
  ]);

  type Open = { id: string | null; customer: string; grand: number | null };
  const byTable = new Map<string, Open>();
  for (const o of ordersRes.data ?? []) {
    if (typeof o.table_label !== "string") continue;
    byTable.set(o.table_label, {
      id: o.id,
      customer: o.customer_name,
      grand:
        Number(o.total_inr) + Number(o.charges_inr ?? 0) + Number(o.delivery_fee ?? 0),
    });
  }
  // A held (parked) bill keeps its table too — until resumed or discarded.
  for (const p of parkedRes.data ?? []) {
    if (typeof p.table_label !== "string" || byTable.has(p.table_label)) continue;
    byTable.set(p.table_label, { id: null, customer: "Held bill", grand: null });
  }

  const rows: TableRow[] = (tblRes.data ?? []).map((t) => {
    const open = byTable.get(t.label);
    return {
      id: t.id,
      label: t.label,
      seats: t.seats,
      occupied: !!open,
      billId: open?.id ?? null,
      customer: open?.customer ?? null,
      grand: open?.grand ?? null,
    };
  });

  return <TablesClient rows={rows} dbReady={!tblRes.error} />;
}
