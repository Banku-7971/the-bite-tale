import { createClient } from "@/lib/supabase/server";
import { loadZone } from "@/lib/zone";
import PosClient, { type HeldBill, type HeldLine } from "./PosClient";

export const metadata = { title: "New Bill — POS" };

type RawAddOn = { id?: unknown; name?: unknown; price?: unknown };
type RawLine = {
  id?: unknown;
  name?: unknown;
  unit?: unknown;
  qty?: unknown;
  addons?: unknown;
  note?: unknown;
};

function normLines(v: unknown): HeldLine[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((e): HeldLine | null => {
      const l = e as RawLine;
      if (typeof l?.id !== "string") return null;
      const addons = Array.isArray(l.addons)
        ? (l.addons as RawAddOn[])
            .filter((a): a is RawAddOn & { id: string } => typeof a?.id === "string")
            .map((a) => ({
              id: a.id,
              name: typeof a.name === "string" ? a.name : "",
              price: Number(a.price) || 0,
            }))
        : [];
      return {
        id: l.id,
        name: typeof l.name === "string" ? l.name : "",
        unit: Number(l.unit) || 0,
        qty: Math.max(1, Math.min(20, Math.round(Number(l.qty) || 1))),
        addons,
        note: typeof l.note === "string" ? l.note : "",
      };
    })
    .filter((l): l is HeldLine => l !== null)
    .slice(0, 15);
}

export default async function PosPage({
  searchParams,
}: {
  searchParams: Promise<{ name?: string; phone?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();

  const [menuRes, catRes, tblRes, parkedRes, cfg] = await Promise.all([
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
    supabase
      .from("parked_bills")
      .select("id,order_type,table_label,customer_name,customer_phone,address,lines,created_at")
      .order("created_at", { ascending: false }),
    loadZone(),
  ]);

  // A table is occupied while it has a dine-in bill that isn't settled —
  // or while a held (parked) bill is sitting on it.
  const { data: open } = await supabase
    .from("orders")
    .select("table_label")
    .eq("order_type", "dine_in")
    .neq("status", "cancelled")
    .neq("payment_status", "paid");
  const occupiedLabels = [
    ...new Set([
      ...(open ?? [])
        .map((o) => (typeof o.table_label === "string" ? o.table_label : null))
        .filter((l): l is string => !!l),
      ...(parkedRes.data ?? [])
        .filter((p) => p.order_type === "dine_in" && typeof p.table_label === "string")
        .map((p) => p.table_label as string),
    ]),
  ];

  const held: HeldBill[] = (parkedRes.data ?? []).map((p) => ({
    id: p.id,
    orderType: (p.order_type ?? "delivery") as HeldBill["orderType"],
    tableLabel: typeof p.table_label === "string" ? p.table_label : "",
    name: typeof p.customer_name === "string" ? p.customer_name : "",
    phone: typeof p.customer_phone === "string" ? p.customer_phone : "",
    address: typeof p.address === "string" ? p.address : "",
    lines: normLines(p.lines),
    createdAt: p.created_at,
  }));

  return (
    <PosClient
      items={menuRes.data ?? []}
      cats={(catRes.data ?? []).map((c) => ({ id: c.id, name: c.name }))}
      tables={tblRes.data ?? []}
      tablesReady={!tblRes.error}
      occupiedLabels={occupiedLabels}
      held={held}
      zone={cfg}
      prefill={{ name: sp.name ?? "", phone: sp.phone ?? "" }}
    />
  );
}
