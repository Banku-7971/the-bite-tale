import { createClient } from "@/lib/supabase/server";
import { formatINR } from "@/lib/dishes";
import { Ban } from "lucide-react";

export const metadata = { title: "Reports â€” POS" };

type SP = { from?: string; to?: string };

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;
  const TODAY = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
  const from = /^\d{4}-\d{2}-\d{2}$/.test(sp.from ?? "") ? sp.from! : TODAY;
  const to = /^\d{4}-\d{2}-\d{2}$/.test(sp.to ?? "") ? sp.to! : TODAY;

  const supabase = await createClient();
  const next = new Date(`${to}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);

  const [{ data: orders }, { data: items }] = await Promise.all([
    supabase
      .from("orders")
      .select("*")
      .gte("created_at", `${from}T00:00:00+05:30`)
      .lt("created_at", `${next.toISOString().slice(0, 10)}T00:00:00+05:30`)
      .order("created_at", { ascending: false }),
    supabase.from("order_items").select("*").limit(5000),
  ]);

  const list = orders ?? [];
  const idSet = new Set(list.map((o) => o.id));
  const lines = (items ?? []).filter((it) => idSet.has(it.order_id));

  const live = list.filter((o) => o.status !== "cancelled");
  const cancelled = list.filter((o) => o.status === "cancelled");

  const grand = (o: Record<string, unknown>) =>
    Number(o.total_inr) + Number(o.charges_inr ?? 0) + Number(o.delivery_fee ?? 0);

  const gross = live.reduce((n, o) => n + grand(o), 0);
  const netFood = live.reduce((n, o) => n + Number(o.total_inr), 0);
  const discounts = live.reduce((n, o) => n + Number(o.discount_inr ?? 0), 0);
  const packing = live.reduce((n, o) => n + Number(o.charges_inr ?? 0), 0);
  const deliveryFees = live.reduce((n, o) => n + Number(o.delivery_fee ?? 0), 0);
  const cash = live
    .filter((o) => o.payment_method === "cod")
    .reduce((n, o) => n + grand(o), 0);
  const upi = gross - cash;
  const unpaid = live.filter((o) => o.payment_status !== "paid");
  const avg = live.length > 0 ? Math.round(gross / live.length) : 0;

  const byType = (t: string) => live.filter((o) => (o.order_type ?? "delivery") === t);

  // item-wise
  const dishAgg = new Map<string, { qty: number; revenue: number }>();
  for (const l of lines) {
    const cur = dishAgg.get(l.item_name) ?? { qty: 0, revenue: 0 };
    cur.qty += l.qty;
    cur.revenue += l.qty * l.unit_price_inr;
    dishAgg.set(l.item_name, cur);
  }
  const dishRows = [...dishAgg.entries()]
    .map(([name, v]) => ({ name, ...v }))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 30);

  const discountedBills = live.filter((o) => Number(o.discount_inr ?? 0) > 0);

  const KPI = ({ label, value, accent }: { label: string; value: string; accent?: string }) => (
    <div className="premium-card p-4">
      <p className="text-[10px] font-bold uppercase tracking-wider text-sand/90">{label}</p>
      <p className={`font-display mt-1 text-2xl font-black ${accent ?? "text-gold"}`}>{value}</p>
    </div>
  );

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-black text-gold">Reports</h1>
          <p className="mt-1 text-sm text-sand/85">
            {from === to ? from : `${from} â†’ ${to}`} Â· Kolkata days
          </p>
        </div>
        {/* GET form â€” no JS needed */}
        <form className="flex flex-wrap items-center gap-2" action="/bills67/reports">
          <input
            type="date"
            name="from"
            defaultValue={from}
            className="rounded-full border border-cream/15 bg-white/5 px-4 py-2 text-xs font-bold text-cream outline-none focus:border-gold/60"
          />
          <input
            type="date"
            name="to"
            defaultValue={to}
            className="rounded-full border border-cream/15 bg-white/5 px-4 py-2 text-xs font-bold text-cream outline-none focus:border-gold/60"
          />
          <button
            type="submit"
            className="rounded-full bg-gold px-4 py-2 text-xs font-black text-[#221809] transition hover:brightness-110"
          >
            Apply
          </button>
        </form>
      </div>

      {/* KPIs */}
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KPI label="Bills (live)" value={String(live.length)} />
        <KPI label="Gross collected" value={formatINR(gross)} />
        <KPI label="Food net" value={formatINR(netFood)} />
        <KPI label="Avg bill" value={formatINR(avg)} />
        <KPI label="Discounts given" value={formatINR(discounts)} accent="text-lime-400" />
        <KPI label="Packing / service" value={formatINR(packing)} />
        <KPI label="Delivery fees" value={formatINR(deliveryFees)} />
        <KPI
          label="Unsettled bills"
          value={`${unpaid.length} Â· ${formatINR(unpaid.reduce((n, o) => n + grand(o), 0))}`}
          accent={unpaid.length > 0 ? "text-chili" : "text-gold"}
        />
      </div>

      {/* splits */}
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="premium-card p-5">
          <h2 className="font-display text-base font-bold">By order type</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {[
              ["Dine-in", byType("dine_in")],
              ["Delivery", byType("delivery")],
              ["Pickup", byType("pickup")],
            ].map(([label, arr]) => {
              const a = arr as typeof live;
              const rev = a.reduce((n, o) => n + grand(o), 0);
              return (
                <li key={label as string} className="flex justify-between">
                  <span className="font-semibold text-sand/90">
                    {label as string} Â· {a.length}
                  </span>
                  <span className="font-black text-gold">{formatINR(rev)}</span>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="premium-card p-5">
          <h2 className="font-display text-base font-bold">By payment</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li className="flex justify-between">
              <span className="font-semibold text-sand/90">
                Cash Â· {live.filter((o) => o.payment_method === "cod").length}
              </span>
              <span className="font-black text-gold">{formatINR(cash)}</span>
            </li>
            <li className="flex justify-between">
              <span className="font-semibold text-sand/90">
                UPI Â· {live.filter((o) => o.payment_method === "upi").length}
              </span>
              <span className="font-black text-gold">{formatINR(upi)}</span>
            </li>
          </ul>
        </div>
        <div className="premium-card p-5">
          <h2 className="font-display text-base font-bold">Settlement</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li className="flex justify-between">
              <span className="font-semibold text-sand/90">
                Paid Â· {live.filter((o) => o.payment_status === "paid").length}
              </span>
              <span className="font-black text-lime-400">
                {formatINR(
                  live
                    .filter((o) => o.payment_status === "paid")
                    .reduce((n, o) => n + grand(o), 0)
                )}
              </span>
            </li>
            <li className="flex justify-between">
              <span className="font-semibold text-sand/90">
                Pending / unpaid Â· {unpaid.length}
              </span>
              <span className="font-black text-chili">
                {formatINR(unpaid.reduce((n, o) => n + grand(o), 0))}
              </span>
            </li>
          </ul>
        </div>
      </div>

      {/* item-wise */}
      <div className="mt-8">
        <h2 className="font-display text-lg font-bold">Item-wise sales</h2>
        {dishRows.length === 0 ? (
          <p className="mt-3 text-sm text-sand/90">No sales in this period.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-cream/10 text-[10px] uppercase text-sand/90">
                  <th className="pb-2">Dish</th>
                  <th className="pb-2 text-right">Qty</th>
                  <th className="pb-2 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream/5">
                {dishRows.map((d) => (
                  <tr key={d.name} className="text-sand/90">
                    <td className="py-2 font-semibold text-cream">{d.name}</td>
                    <td className="py-2 text-right font-bold">{d.qty}</td>
                    <td className="py-2 text-right font-black text-gold">
                      {formatINR(d.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* discounted bills */}
      {discountedBills.length > 0 && (
        <div className="mt-8">
          <h2 className="font-display text-lg font-bold">Discounted bills</h2>
          <ul className="mt-3 space-y-2">
            {discountedBills.map((o) => (
              <li
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-lime-500/20 bg-lime-500/5 px-4 py-2.5 text-sm"
              >
                <span className="font-bold text-cream">
                  #{o.id.slice(0, 8).toUpperCase()} Â· {o.customer_name}
                </span>
                <span className="font-black text-lime-400">
                  âˆ’{formatINR(Number(o.discount_inr))} off Â· bill{" "}
                  {formatINR(grand(o))}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* cancelled */}
      {cancelled.length > 0 && (
        <div className="mt-8">
          <h2 className="font-display flex items-center gap-2 text-lg font-bold">
            <Ban className="h-4 w-4 text-chili" /> Cancelled bills ({cancelled.length})
          </h2>
          <ul className="mt-3 space-y-2">
            {cancelled.map((o) => (
              <li
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-chili/20 bg-chili/5 px-4 py-2.5 text-sm"
              >
                <span className="font-bold text-cream">
                  #{o.id.slice(0, 8).toUpperCase()} Â· {o.customer_name} Â·{" "}
                  {formatINR(grand(o))}
                </span>
                <span className="text-xs font-semibold text-chili">
                  {o.cancel_reason || "no reason given"} Â·{" "}
                  {new Date(o.created_at).toLocaleString("en-IN", {
                    day: "numeric",
                    month: "short",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
