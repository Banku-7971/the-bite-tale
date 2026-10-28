import { createClient } from "@/lib/supabase/server";
import { loadZone } from "@/lib/zone";
import PosClient from "./PosClient";

export const metadata = { title: "New Bill — POS" };

export default async function PosPage({
  searchParams,
}: {
  searchParams: Promise<{ name?: string; phone?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();

  const [menuRes, catRes, tblRes, cfg] = await Promise.all([
    supabase
      .from("menu_items")
      .select("id,name,price_inr,is_veg,is_available,category_id,add_ons")
      .order("name"),
    supabase.from("categories").select("id,name").order("sort_order"),
    supabase
      .from("dine_tables")
      .select("id,label,seats,sort_order")
      .order("sort_order")
      .order("label"),
    loadZone(),
  ]);

  // A table is occupied while it has a dine-in bill that isn't settled.
  // (If the POS SQL hasn't run yet this returns an error → everything reads free.)
  const { data: open } = await supabase
    .from("orders")
    .select("table_label")
    .eq("order_type", "dine_in")
    .neq("status", "cancelled")
    .neq("payment_status", "paid");
  const occupiedLabels = [
    ...new Set(
      (open ?? [])
        .map((o) => (typeof o.table_label === "string" ? o.table_label : null))
        .filter((l): l is string => !!l)
    ),
  ];

  return (
    <PosClient
      items={menuRes.data ?? []}
      cats={(catRes.data ?? []).map((c) => ({ id: c.id, name: c.name }))}
      tables={tblRes.data ?? []}
      tablesReady={!tblRes.error}
      occupiedLabels={occupiedLabels}
      zone={cfg}
      prefill={{ name: sp.name ?? "", phone: sp.phone ?? "" }}
    />
  );
}
