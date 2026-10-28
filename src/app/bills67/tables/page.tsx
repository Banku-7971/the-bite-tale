import { createClient } from "@/lib/supabase/server";
import TablesClient, { type TableRow } from "./TablesClient";

export const metadata = { title: "Dine-in Tables — POS" };

export default async function TablesPage() {
  const supabase = await createClient();

  const [tblRes, ordersRes] = await Promise.all([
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
  ]);

  const byTable = new Map<string, { id: string; customer: string; grand: number }>();
  for (const o of ordersRes.data ?? []) {
    if (typeof o.table_label !== "string") continue;
    byTable.set(o.table_label, {
      id: o.id,
      customer: o.customer_name,
      grand:
        Number(o.total_inr) + Number(o.charges_inr ?? 0) + Number(o.delivery_fee ?? 0),
    });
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

  return (
    <TablesClient rows={rows} dbReady={!tblRes.error} />
  );
}
