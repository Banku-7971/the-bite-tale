import { createClient } from "@/lib/supabase/server";
import BillsClient, { type BillRow } from "./BillsClient";

export const metadata = { title: "Bills — POS" };

type SP = {
  date?: string;
  all?: string;
  payment?: string;
  status?: string;
  phone?: string;
};

export default async function BillsPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();

  // Default view = all dates (newest first). Passing ?date=YYYY-MM-DD or
  // picking a day in the UI narrows to that day; ?all=1 forces all dates.
  const TODAY = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
  const dateParam = /^\d{4}-\d{2}-\d{2}$/.test(sp.date ?? "") ? sp.date! : "";
  const all = sp.all === "1" || !dateParam;
  const date = dateParam || TODAY;

  let query = supabase.from("orders").select("*").order("created_at", { ascending: false });

  if (!all) {
    const next = new Date(`${date}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    query = query
      .gte("created_at", `${date}T00:00:00+05:30`)
      .lt("created_at", `${next.toISOString().slice(0, 10)}T00:00:00+05:30`);
  }
  if (sp.payment === "pending" || sp.payment === "paid" || sp.payment === "unpaid")
    query = query.eq("payment_status", sp.payment);
  if (sp.status === "cancelled") query = query.eq("status", "cancelled");
  else if (sp.status === "live")
    query = query.in("status", ["placed", "preparing", "out_for_delivery"]);
  if (sp.phone && /^[0-9]{4,12}$/.test(sp.phone.replace(/\D/g, "")))
    query = query.eq("customer_phone", sp.phone.replace(/\D/g, ""));

  const { data: orders, error } = await query.limit(300);

  // Guard: if the POS SQL hasn't run yet the new columns just come back missing —
  // build rows defensively so the page never crashes.
  const ids = (orders ?? []).map((o) => o.id as string);
  let items: { order_id: string; item_name: string; qty: number }[] | null = null;
  if (ids.length > 0) {
    const res = await supabase
      .from("order_items")
      .select("order_id,item_name,qty")
      .in("order_id", ids);
    items = res.data;
  }

  const byOrder = new Map<string, { name: string; qty: number }[]>();
  for (const it of items ?? []) {
    const arr = byOrder.get(it.order_id) ?? [];
    arr.push({ name: it.item_name, qty: it.qty });
    byOrder.set(it.order_id, arr);
  }

  const rows: BillRow[] = (orders ?? []).map((o) => ({
    id: o.id,
    created_at: o.created_at,
    customer_name: o.customer_name,
    customer_phone: o.customer_phone,
    total_inr: o.total_inr,
    delivery_fee: typeof o.delivery_fee === "number" ? o.delivery_fee : 0,
    charges_inr: typeof o.charges_inr === "number" ? o.charges_inr : 0,
    discount_inr: typeof o.discount_inr === "number" ? o.discount_inr : 0,
    payment_method: o.payment_method,
    payment_status: o.payment_status ?? "pending",
    status: o.status,
    order_type: o.order_type ?? "delivery",
    table_label: typeof o.table_label === "string" ? o.table_label : null,
    cancel_reason: typeof o.cancel_reason === "string" ? o.cancel_reason : null,
    token_no: typeof o.token_no === "number" ? o.token_no : null,
    items: byOrder.get(o.id) ?? [],
  }));

  return (
    <BillsClient
      rows={rows}
      dbReady={!error}
      filters={{
        date: all ? "" : date,
        all,
        payment: sp.payment ?? "all",
        status: sp.status ?? "all",
        phone: sp.phone ?? "",
      }}
      today={TODAY}
    />
  );
}
