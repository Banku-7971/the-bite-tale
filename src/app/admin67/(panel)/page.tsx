import Link from "next/link";
import {
  ArrowUpRight,
  BarChart3,
  Bike,
  Eye,
  IndianRupee,
  MousePointerClick,
  ShoppingBag,
  TrendingUp,
  Users,
  TriangleAlert,
  UtensilsCrossed,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatINR } from "@/lib/dishes";
import { getSiteSettings } from "@/lib/settings";
import KitchenToggle from "./KitchenToggle";

export const instant = false;

type Series = {
  day: string;
  visitors: number;
  views: number;
  sessions: number;
  orders: number;
  revenue: number;
  delivered: number;
  cancelled: number;
};

type Analytics = {
  totals: {
    visitors: number;
    views: number;
    sessions: number;
    orders: number;
    revenue: number;
    delivered: number;
    cancelled: number;
    aov: number;
  };
  today: { visitors: number; views: number; orders: number; revenue: number };
  live: { visitors: number; pages: number };
  series: Series[];
  sources: { source: string; views: number; visitors: number }[];
  pages: { path: string; views: number; visitors: number }[];
  devices: { device: string; views: number }[];
  hours: { hour: number; orders: number }[];
  dishes: { name: string; qty: number; revenue: number }[];
};

const EMPTY: Analytics = {
  totals: {
    visitors: 0,
    views: 0,
    sessions: 0,
    orders: 0,
    revenue: 0,
    delivered: 0,
    cancelled: 0,
    aov: 0,
  },
  today: { visitors: 0, views: 0, orders: 0, revenue: 0 },
  live: { visitors: 0, pages: 0 },
  series: [],
  sources: [],
  pages: [],
  devices: [],
  hours: [],
  dishes: [],
};

const DAY_LABEL = (iso: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });

function Stat({
  icon: Icon,
  label,
  value,
  sub,
  accent = "text-gold",
}: {
  icon: typeof Users;
  label: string;
  value: string;
  sub: string;
  accent?: string;
}) {
  return (
    <div className="premium-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-cream/5">
          <Icon className={`h-4.5 w-4.5 ${accent}`} />
        </span>
      </div>
      <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-sand/90">
        {label}
      </p>
      <p className="font-display mt-1 text-2xl font-black sm:text-3xl">{value}</p>
      <p className="mt-1 text-[11px] text-sand/90">{sub}</p>
    </div>
  );
}

/** Visitors + orders, one group per day. */
function TrafficChart({ series }: { series: Series[] }) {
  if (!series.length) return <ChartEmpty />;
  const W = 760;
  const H = 210;
  const PAD_B = 26;
  const PAD_T = 14;
  const max = Math.max(1, ...series.map((s) => Math.max(s.visitors, s.orders)));
  const n = series.length;
  const slot = W / n;
  const bw = Math.min(14, slot / 3.4);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-[210px] w-full"
      role="img"
      aria-label="Visitors and orders per day"
    >
      {[0.25, 0.5, 0.75, 1].map((g) => (
        <line
          key={g}
          x1={0}
          x2={W}
          y1={PAD_T + (1 - g) * (H - PAD_T - PAD_B)}
          y2={PAD_T + (1 - g) * (H - PAD_T - PAD_B)}
          stroke="rgba(43,33,24,0.07)"
          strokeWidth={1}
        />
      ))}
      {series.map((s, i) => {
        const x = i * slot + (slot - bw * 2 - 3) / 2;
        const h = (v: number) => (v / max) * (H - PAD_T - PAD_B);
        const hv = h(s.visitors);
        const ho = h(s.orders);
        return (
          <g key={s.day}>
            <title>{`${DAY_LABEL(s.day)} â€” ${s.visitors} visitors, ${s.orders} orders`}</title>
            <rect
              x={x}
              y={H - PAD_B - hv}
              width={bw}
              height={Math.max(hv, 1)}
              rx={bw / 2.5}
              fill="#b87a08"
              opacity={0.9}
            />
            <rect
              x={x + bw + 3}
              y={H - PAD_B - ho}
              width={bw}
              height={Math.max(ho, 1)}
              rx={bw / 2.5}
              fill="#d9481f"
              opacity={0.9}
            />
            {(i % 2 === 0 || n <= 8) && (
              <text
                x={i * slot + slot / 2}
                y={H - 8}
                textAnchor="middle"
                className="fill-sand"
                fontSize={10}
                fontWeight={700}
              >
                {DAY_LABEL(s.day).split(" ")[0]}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** Revenue as a filled area. */
function RevenueChart({ series }: { series: Series[] }) {
  if (!series.length) return <ChartEmpty />;
  const W = 760;
  const H = 150;
  const max = Math.max(1, ...series.map((s) => s.revenue));
  const n = series.length;
  const pts = series.map((s, i) => {
    const x = n === 1 ? W / 2 : (i / (n - 1)) * W;
    const y = H - 10 - (s.revenue / max) * (H - 26);
    return [x, y] as const;
  });
  const line = pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const area = `M0,${H} L${line.replace(/ /g, " L")} L${W},${H} Z`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-[150px] w-full"
      role="img"
      aria-label="Revenue per day"
    >
      <defs>
        <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e9a319" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#e9a319" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#rev)" />
      <polyline
        points={line}
        fill="none"
        stroke="#b87a08"
        strokeWidth={2.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {pts.map((p, i) => (
        <circle
          key={series[i].day}
          cx={p[0]}
          cy={p[1]}
          r={3}
          fill="#fff"
          stroke="#b87a08"
          strokeWidth={2}
        >
          <title>{`${DAY_LABEL(series[i].day)} â€” ${formatINR(series[i].revenue)}`}</title>
        </circle>
      ))}
    </svg>
  );
}

function ChartEmpty() {
  return (
    <div className="grid h-[210px] place-items-center rounded-xl border border-dashed border-cream/15 text-sm text-sand/90">
      No data yet
    </div>
  );
}

/** 24 slim bars â€” when the kitchen gets busy. */
function HourChart({ hours }: { hours: { hour: number; orders: number }[] }) {
  const map = new Map(hours.map((h) => [h.hour, h.orders]));
  const max = Math.max(1, ...hours.map((h) => h.orders));
  return (
    <div>
      <div className="flex h-24 items-end gap-[3px]">
        {Array.from({ length: 24 }, (_, h) => {
          const v = map.get(h) ?? 0;
          return (
            <div
              key={h}
              title={`${h}:00 â€” ${v} order${v === 1 ? "" : "s"}`}
              className="flex-1 rounded-t bg-gradient-to-t from-chili/70 to-gold"
              style={{ height: `${Math.max(3, (v / max) * 100)}%`, opacity: v ? 1 : 0.18 }}
            />
          );
        })}
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] font-bold text-sand/85">
        <span>12 AM</span>
        <span>6 AM</span>
        <span>12 PM</span>
        <span>6 PM</span>
        <span>11 PM</span>
      </div>
    </div>
  );
}

function BarList({
  rows,
  total,
  format = (v: number) => String(v),
}: {
  rows: { label: string; value: number; sub?: string }[];
  total: number;
  format?: (v: number) => string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) {
    return <p className="py-6 text-center text-sm text-sand/90">No data yet</p>;
  }
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate font-semibold capitalize">{r.label}</span>
            <span className="shrink-0 font-bold text-gold">
              {format(r.value)}
              {r.sub ? (
                <span className="ml-1.5 text-[11px] font-medium text-sand/85">
                  {r.sub}
                </span>
              ) : null}
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-cream/8">
            <div
              className="h-full rounded-full bg-gradient-to-r from-chili to-gold"
              style={{ width: `${(r.value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
      {total > 0 && (
        <li className="pt-1 text-right text-[11px] text-sand/85">
          {format(total)} total
        </li>
      )}
    </ul>
  );
}

export default async function AdminDashboard() {
  const supabase = await createClient();

  const [
    { data: analytics, error: analyticsError },
    { data: recent },
    { data: openOrders },
    settings,
  ] = await Promise.all([
    supabase.rpc("admin_analytics", { p_days: 14 }),
    supabase
      .from("orders")
      .select("id,customer_name,total_inr,delivery_fee,status,created_at")
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("orders")
      .select("id,status")
      .in("status", ["placed", "preparing", "out_for_delivery"]),
    getSiteSettings().catch(() => null),
  ]);

  // Merge over the empty shape so a partial payload can never crash a card.
  const raw = (analytics ?? {}) as Partial<Analytics>;
  const a: Analytics = {
    ...EMPTY,
    ...raw,
    totals: { ...EMPTY.totals, ...(raw.totals ?? {}) },
    today: { ...EMPTY.today, ...(raw.today ?? {}) },
    live: { ...EMPTY.live, ...(raw.live ?? {}) },
    series: raw.series ?? [],
    sources: raw.sources ?? [],
    pages: raw.pages ?? [],
    devices: raw.devices ?? [],
    hours: raw.hours ?? [],
    dishes: raw.dishes ?? [],
  };
  const trackingMissing = !!analyticsError;
  const accepting = settings?.acceptingOrders ?? true;

  const conversion =
    a.totals.visitors > 0
      ? (a.totals.orders / a.totals.visitors) * 100
      : 0;

  return (
    <div>
      {/* â”€â”€ Header â”€â”€ */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold">
            {new Date().toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </p>
          <h1 className="font-display mt-1 text-3xl font-black sm:text-4xl">
            Kitchen command centre
          </h1>
          <p className="mt-1 text-sm text-sand/85">
            {openOrders?.length
              ? `${openOrders.length} order${openOrders.length === 1 ? "" : "s"} in flight right now.`
              : "No orders in the kitchen right now."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-cream/15 bg-card px-4 py-2 text-sm font-bold">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-leaf opacity-70" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-leaf" />
            </span>
            {a.live.visitors} live now
          </span>
          <KitchenToggle accepting={accepting} />
        </div>
      </div>

      {trackingMissing && (
        <p className="mt-6 flex items-start gap-2.5 rounded-2xl border border-chili/40 bg-chili/10 px-4 py-3 text-sm font-semibold text-chili">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          Traffic tracking is not wired up yet â€” run{" "}
          <code className="rounded bg-chili/15 px-1.5 py-0.5 font-mono text-xs">
            supabase/admin-panel-v2.sql
          </code>{" "}
          in Supabase and reload.
        </p>
      )}

      {/* â”€â”€ KPI row â”€â”€ */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Stat
          icon={Users}
          label="Visitors Â· 14d"
          value={a.totals.visitors.toLocaleString("en-IN")}
          sub={`${a.today.visitors} today`}
        />
        <Stat
          icon={Eye}
          label="Page views Â· 14d"
          value={a.totals.views.toLocaleString("en-IN")}
          sub={`${a.today.views} today`}
        />
        <Stat
          icon={ShoppingBag}
          label="Orders Â· 14d"
          value={a.totals.orders.toLocaleString("en-IN")}
          sub={`${a.today.orders} today`}
        />
        <Stat
          icon={IndianRupee}
          label="Revenue Â· 14d"
          value={formatINR(a.totals.revenue)}
          sub={`${formatINR(a.today.revenue)} today`}
        />
        <Stat
          icon={TrendingUp}
          label="Avg order"
          value={formatINR(a.totals.aov)}
          sub={`${a.totals.delivered} delivered Â· ${a.totals.cancelled} cancelled`}
          accent="text-leaf"
        />
        <Stat
          icon={MousePointerClick}
          label="Conversion"
          value={`${conversion.toFixed(1)}%`}
          sub={`${a.totals.sessions.toLocaleString("en-IN")} sessions`}
          accent="text-chili"
        />
      </div>

      {/* â”€â”€ Charts â”€â”€ */}
      <div className="mt-4 grid gap-4 lg:grid-cols-[1.45fr_1fr]">
        <div className="premium-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display flex items-center gap-2 text-lg font-bold">
              <BarChart3 className="h-4.5 w-4.5 text-gold" /> Traffic &amp; orders
            </h2>
            <div className="flex items-center gap-4 text-[11px] font-bold">
              <span className="flex items-center gap-1.5 text-sand/90">
                <span className="h-2.5 w-2.5 rounded-full bg-gold" /> Visitors
              </span>
              <span className="flex items-center gap-1.5 text-sand/90">
                <span className="h-2.5 w-2.5 rounded-full bg-chili" /> Orders
              </span>
            </div>
          </div>
          <div className="mt-4">
            <TrafficChart series={a.series} />
          </div>
        </div>

        <div className="premium-card p-5">
          <h2 className="font-display flex items-center gap-2 text-lg font-bold">
            <IndianRupee className="h-4.5 w-4.5 text-gold" /> Revenue Â· last 14
            days
          </h2>
          <div className="mt-4">
            <RevenueChart series={a.series} />
          </div>
        </div>
      </div>

      {/* â”€â”€ Mid row â”€â”€ */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="premium-card p-5">
          <h2 className="font-display flex items-center gap-2 text-lg font-bold">
            <UtensilsCrossed className="h-4.5 w-4.5 text-gold" /> Top dishes
          </h2>
          <div className="mt-4">
            <BarList
              rows={a.dishes.map((d) => ({
                label: d.name,
                value: d.qty,
                sub: formatINR(d.revenue),
              }))}
              total={a.dishes.reduce((n, d) => n + d.qty, 0)}
              format={(v) => `${v}`}
            />
          </div>
        </div>

        <div className="premium-card p-5">
          <h2 className="font-display flex items-center gap-2 text-lg font-bold">
            <TrendingUp className="h-4.5 w-4.5 text-gold" /> Traffic sources
          </h2>
          <div className="mt-4">
            <BarList
              rows={a.sources.map((s) => ({
                label: s.source,
                value: s.views,
                sub: `${s.visitors} visitors`,
              }))}
              total={a.totals.views}
            />
          </div>
        </div>

        <div className="premium-card p-5">
          <h2 className="font-display flex items-center gap-2 text-lg font-bold">
            <Bike className="h-4.5 w-4.5 text-gold" /> Orders by hour
          </h2>
          <div className="mt-6">
            <HourChart hours={a.hours} />
          </div>
          <div className="mt-5 border-t border-cream/10 pt-4">
            <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-sand/90">
              Devices
            </p>
            <BarList
              rows={a.devices.map((d) => ({ label: d.device, value: d.views }))}
              total={a.totals.views}
            />
          </div>
        </div>
      </div>

      {/* â”€â”€ Bottom row â”€â”€ */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="premium-card p-5">
          <h2 className="font-display text-lg font-bold">Most visited pages</h2>
          <ul className="mt-4 space-y-2">
            {a.pages.length === 0 && (
              <li className="py-4 text-center text-sm text-sand/90">
                No traffic recorded yet
              </li>
            )}
            {a.pages.map((p) => (
              <li
                key={p.path}
                className="flex items-center justify-between gap-3 border-b border-cream/5 pb-2 text-sm last:border-0"
              >
                <span className="truncate font-mono text-xs font-semibold">
                  {p.path}
                </span>
                <span className="shrink-0 text-xs font-bold text-sand/85">
                  {p.views} views Â· {p.visitors} visitors
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="premium-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Latest orders</h2>
            <Link
              href="/admin67/orders"
              className="flex items-center gap-1 text-xs font-bold text-gold hover:underline"
            >
              All orders <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <ul className="mt-4 space-y-2">
            {(recent ?? []).length === 0 && (
              <li className="py-4 text-center text-sm text-sand/90">
                No orders yet
              </li>
            )}
            {(recent ?? []).map((o) => (
              <li
                key={o.id}
                className="flex items-center justify-between gap-3 border-b border-cream/5 pb-2 text-sm last:border-0"
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold">
                    {o.customer_name}
                  </span>
                  <span className="block font-mono text-[11px] text-sand/90">
                    #{o.id.slice(0, 8).toUpperCase()} Â·{" "}
                    {new Date(o.created_at).toLocaleString("en-IN", {
                      day: "numeric",
                      month: "short",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </span>
                </span>
                <span className="shrink-0 text-right">
                  <span className="block font-display font-black text-gold">
                    {formatINR(o.total_inr + (o.delivery_fee ?? 0))}
                  </span>
                  <span className="block text-[11px] capitalize text-sand/90">
                    {o.status.replaceAll("_", " ")}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
