import { createClient } from "@/lib/supabase/server";
import DayCloseClient, { type CloseRow } from "./DayCloseClient";

export const metadata = { title: "Day Close — POS" };

export default async function DayClosePage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const sp = await searchParams;
  const TODAY = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
  const date = /^\d{4}-\d{2}-\d{2}$/.test(sp.date ?? "") ? sp.date! : TODAY;

  const supabase = await createClient();
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);

  const [ordersRes, closesRes] = await Promise.all([
    supabase
      .from("orders")
      .select("total_inr,charges_inr,delivery_fee,payment_method,payment_status,status,created_at")
      .gte("created_at", `${date}T00:00:00+05:30`)
      .lt("created_at", `${next.toISOString().slice(0, 10)}T00:00:00+05:30`),
    supabase
      .from("day_closes")
      .select("*")
      .order("sale_date", { ascending: false })
      .limit(14),
  ]);

  const dayOrders = (ordersRes.data ?? []).filter((o) => o.status !== "cancelled");
  const expectedCash = dayOrders
    .filter((o) => o.payment_method !== "upi")
    .reduce((n, o) => n + Number(o.total_inr) + Number(o.charges_inr ?? 0) + Number(o.delivery_fee ?? 0), 0);
  const expectedUpi = dayOrders
    .filter((o) => o.payment_method === "upi")
    .reduce((n, o) => n + Number(o.total_inr) + Number(o.charges_inr ?? 0) + Number(o.delivery_fee ?? 0), 0);

  const existing = (closesRes.data ?? []).find((c) => c.sale_date === date);

  const history: CloseRow[] = (closesRes.data ?? []).map((c) => ({
    sale_date: c.sale_date,
    opening_float: c.opening_float,
    expected_cash: c.expected_cash,
    expected_upi: c.expected_upi,
    counted_cash: c.counted_cash,
    counted_upi: c.counted_upi,
    order_count: c.order_count,
    note: c.note ?? "",
    closed_at: c.closed_at,
  }));

  return (
    <DayCloseClient
      date={date}
      today={TODAY}
      dayCount={dayOrders.length}
      expectedCash={expectedCash}
      expectedUpi={expectedUpi}
      existing={
        existing
          ? {
              opening_float: existing.opening_float,
              counted_cash: existing.counted_cash,
              counted_upi: existing.counted_upi,
              note: existing.note ?? "",
            }
          : null
      }
      dbReady={!closesRes.error}
      history={history}
    />
  );
}
