import { createClient } from "@/lib/supabase/server";
import { formatINR } from "@/lib/dishes";

export const metadata = { title: "Daily Sales â€” Admin" };

type DailySale = {
  sale_date: string;
  order_count: number;
  gross_revenue: number;
  delivery_revenue: number;
  cash_revenue: number;
  upi_revenue: number;
  paid_count: number;
  pending_count: number;
};

export default async function DailySalesPage() {
  const supabase = await createClient();
  // ISO "YYYY-MM-DD" in IST â€” matches daily_sales.sale_date exactly.
  // (en-IN formatting is day-first, which cannot build a timestamp.)
  const TODAY = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
  const tomorrowDate = new Date(`${TODAY}T00:00:00Z`);
  tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 1);
  const TOMORROW = tomorrowDate.toISOString().slice(0, 10);

  const [{ data: sales }, { data: orders }, { data: items }] =
    await Promise.all([
      supabase
        .from("daily_sales")
        .select("*")
        .order("sale_date", { ascending: false })
        .limit(30),
      supabase
        .from("orders")
        .select("*")
        .gte("created_at", `${TODAY}T00:00:00+05:30`)
        .lt("created_at", `${TOMORROW}T00:00:00+05:30`)
        .order("created_at", { ascending: false }),
      supabase.from("order_items").select("*").limit(3000),
    ]);

  // Today's numbers. Aggregates (numeric/int8) arrive as strings from REST,
  // so coerce before doing arithmetic or formatting.
  const todaySale = (sales ?? []).find((s) => s.sale_date === TODAY);
  const t = todaySale
    ? {
        order_count: Number(todaySale.order_count) || 0,
        gross_revenue: Number(todaySale.gross_revenue) || 0,
        delivery_revenue: Number(todaySale.delivery_revenue) || 0,
        cash_revenue: Number(todaySale.cash_revenue) || 0,
        upi_revenue: Number(todaySale.upi_revenue) || 0,
        paid_count: Number(todaySale.paid_count) || 0,
        pending_count: Number(todaySale.pending_count) || 0,
      }
    : {
        order_count: 0,
        gross_revenue: 0,
        delivery_revenue: 0,
        cash_revenue: 0,
        upi_revenue: 0,
        paid_count: 0,
        pending_count: 0,
      };

  // Top dishes today
  const dishQty = new Map<string, { name: string; qty: number; revenue: number }>();
  for (const it of items ?? []) {
    const order = (orders ?? []).find((o) => o.id === it.order_id);
    if (!order) continue;
    const d = new Date(order.created_at);
    const dStr = d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    if (dStr !== TODAY) continue;
    const cur = dishQty.get(it.item_name) ?? { name: it.item_name, qty: 0, revenue: 0 };
    cur.qty += it.qty;
    cur.revenue += it.qty * it.unit_price_inr;
    dishQty.set(it.item_name, cur);
  }
  const topDishes = Array.from(dishQty.values())
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 8);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-black">Daily sales</h1>
          <p className="mt-1 text-sm text-sand/85">
            {TODAY} Â· cash, UPI and order counts
          </p>
        </div>
      </div>

      {/* KPI cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="premium-card p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-sand/90">
            Orders today
          </p>
          <p className="font-display mt-1 text-3xl font-black text-gold">
            {t.order_count}
          </p>
        </div>
        <div className="premium-card p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-sand/90">
            Gross revenue
          </p>
          <p className="font-display mt-1 text-3xl font-black text-gold">
            {formatINR(t.gross_revenue)}
          </p>
        </div>
        <div className="premium-card p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-sand/90">
            Cash (COD)
          </p>
          <p className="font-display mt-1 text-3xl font-black text-gold">
            {formatINR(t.cash_revenue)}
          </p>
        </div>
        <div className="premium-card p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-sand/90">
            UPI
          </p>
          <p className="font-display mt-1 text-3xl font-black text-gold">
            {formatINR(t.upi_revenue)}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="premium-card p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-sand/90">
            Paid
          </p>
          <p className="font-display mt-1 text-3xl font-black text-lime-700">
            {t.paid_count}
          </p>
        </div>
        <div className="premium-card p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-sand/90">
            Pending payment
          </p>
          <p className="font-display mt-1 text-3xl font-black text-chili">
            {t.pending_count}
          </p>
        </div>
        <div className="premium-card p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-sand/90">
            Delivery fees
          </p>
          <p className="font-display mt-1 text-3xl font-black text-gold">
            {formatINR(t.delivery_revenue)}
          </p>
        </div>
        <div className="premium-card p-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-sand/90">
            Net (after delivery)
          </p>
          <p className="font-display mt-1 text-3xl font-black text-gold">
            {formatINR(t.gross_revenue - t.delivery_revenue)}
          </p>
        </div>
      </div>

      {/* Top dishes */}
      <div className="mt-8">
        <h2 className="font-display text-lg font-bold">Top dishes today</h2>
        <div className="mt-4">
          {topDishes.length === 0 ? (
            <p className="text-sm text-sand/90">No dishes sold today yet.</p>
          ) : (
            <ul className="space-y-2">
              {topDishes.map((d) => (
                <li key={d.name} className="flex items-center justify-between gap-3 border-b border-cream/5 pb-2 last:border-0 text-sm">
                  <span className="font-semibold">{d.name}</span>
                  <div className="flex items-center gap-3 text-right">
                    <span className="font-bold text-sand/85">{d.qty}Ã—</span>
                    <span className="font-black text-gold">{formatINR(d.revenue)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Recent orders */}
      <div className="mt-8">
        <h2 className="font-display text-lg font-bold">Orders today</h2>
        <div className="mt-4 space-y-2">
          {(orders ?? []).length === 0 ? (
            <p className="text-sm text-sand/90">No orders today yet.</p>
          ) : (
            (orders ?? []).map((o) => (
              <div
                key={o.id}
                className="flex items-center justify-between gap-3 border-b border-cream/5 pb-2 last:border-0 text-sm"
              >
                <div className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{o.customer_name}</span>
                  <span className="block text-[11px] text-sand/90">
                    #{o.id.slice(0, 8).toUpperCase()} Â·{" "}
                    {new Date(o.created_at).toLocaleTimeString("en-IN", {
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-right">
                  <span className="font-black text-gold">{formatINR(o.total_inr + (o.delivery_fee ?? 0))}</span>
                  <span className={`text-[11px] font-bold capitalize ${o.payment_status === "paid" ? "text-lime-700" : "text-chili"}`}>
                    {o.payment_status ?? "pending"}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Last 30 days trend */}
      <div className="mt-8">
        <h2 className="font-display text-lg font-bold">Last 30 days</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-cream/10">
                <th className="pb-2 text-xs font-bold uppercase text-sand/90">Date</th>
                <th className="pb-2 text-xs font-bold uppercase text-sand/90 text-right">Orders</th>
                <th className="pb-2 text-xs font-bold uppercase text-sand/90 text-right">Revenue</th>
                <th className="pb-2 text-xs font-bold uppercase text-sand/90 text-right">Cash</th>
                <th className="pb-2 text-xs font-bold uppercase text-sand/90 text-right">UPI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream/5">
              {(sales ?? []).map((s) => (
                <tr key={s.sale_date} className="text-sand/90">
                  <td className="py-2 font-mono">{s.sale_date}</td>
                  <td className="py-2 text-right font-semibold">{Number(s.order_count) || 0}</td>
                  <td className="py-2 text-right">{formatINR(Number(s.gross_revenue) || 0)}</td>
                  <td className="py-2 text-right">{formatINR(Number(s.cash_revenue) || 0)}</td>
                  <td className="py-2 text-right">{formatINR(Number(s.upi_revenue) || 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
