import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  ClipboardList,
  ReceiptText,
  Star,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { cacheLife } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { formatINR } from "@/lib/dishes";
import { deleteReviewForm } from "./review-actions";

export const metadata = { title: "Dashboard — Admin" };

const STATUS_COLORS: Record<string, string> = {
  placed: "#e9a319",
  preparing: "#d9481f",
  out_for_delivery: "#4aa8ff",
  delivered: "#6faf3f",
  cancelled: "#8a8178",
};

type Order = { id: string; total_inr: number; status: string; created_at: string };
type Item = { item_name: string; qty: number };

// Date math lives in a cached helper (pure render + prerender-safe).
async function getRange(): Promise<{
  todayKey: string;
  days: { key: string; label: string }[];
}> {
  "use cache";
  cacheLife("minutes");
  const now = Date.now();
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now - i * 86400000);
    days.push({
      key: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString("en-IN", { weekday: "short" }),
    });
  }
  return { todayKey: new Date(now).toISOString().slice(0, 10), days };
}

function Stat({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: typeof Banknote;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="rounded-2xl border border-cream/10 bg-card p-5">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-gold/15 text-gold">
        <Icon className="h-5 w-5" />
      </span>
      <p className="mt-3 text-xs font-bold uppercase tracking-wider text-sand/55">
        {label}
      </p>
      <p className="font-display mt-1 text-3xl font-black">{value}</p>
      <p className="mt-1 text-xs text-sand/55">{sub}</p>
    </div>
  );
}

function RevenueChart({ days }: { days: { label: string; total: number }[] }) {
  const max = Math.max(1, ...days.map((d) => d.total));
  return (
    <div className="rounded-2xl border border-cream/10 bg-card p-5">
      <h2 className="font-display text-lg font-bold">Revenue · last 7 days</h2>
      <div className="mt-4 flex h-44 items-end gap-2">
        {days.map((d) => (
          <div key={d.label} className="flex flex-1 flex-col items-center gap-1.5">
            <span className="text-[10px] font-bold text-sand/60">
              {d.total > 0 ? `₹${d.total >= 1000 ? `${(d.total / 1000).toFixed(1)}k` : d.total}` : ""}
            </span>
            <div
              className="w-full rounded-t-lg bg-gradient-to-t from-golddeep to-gold"
              style={{ height: `${Math.max(4, (d.total / max) * 120)}px` }}
              title={`${d.label}: ${formatINR(d.total)}`}
            />
            <span className="text-[10px] font-bold uppercase text-sand/50">
              {d.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default async function AdminDashboard() {
  const supabase = await createClient();
  const [{ data: orders }, { data: items }, { data: reviews }, range] = await Promise.all([
    supabase
      .from("orders")
      .select("id,total_inr,status,created_at")
      .order("created_at", { ascending: false })
      .limit(500),
    supabase.from("order_items").select("item_name,qty").limit(1500),
    supabase
      .from("reviews")
      .select("id,menu_item_id,rating,title,body,created_at,menu_items(name)")
      .order("created_at", { ascending: false })
      .limit(10),
    getRange(),
  ]);

  const list = (orders ?? []) as Order[];
  const lines = (items ?? []) as Item[];

  const revenue = list.reduce((n, o) => n + o.total_inr, 0);
  const today = list.filter((o) => o.created_at.slice(0, 10) === range.todayKey);
  const todayRevenue = today.reduce((n, o) => n + o.total_inr, 0);
  const active = list.filter(
    (o) => o.status === "placed" || o.status === "preparing"
  ).length;

  // last 7 days series (oldest → newest)
  const days = range.days.map((d) => ({
    ...d,
    total: list
      .filter((o) => o.created_at.slice(0, 10) === d.key)
      .reduce((n, o) => n + o.total_inr, 0),
  }));

  const byStatus = new Map<string, number>();
  for (const o of list) byStatus.set(o.status, (byStatus.get(o.status) ?? 0) + 1);

  const byDish = new Map<string, number>();
  for (const l of lines) byDish.set(l.item_name, (byDish.get(l.item_name) ?? 0) + l.qty);
  const topDishes = [...byDish.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const topMax = Math.max(1, ...topDishes.map(([, q]) => q));

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-black">Namaste, Chef</h1>
          <p className="mt-1 text-sm text-sand/60">
            Here&apos;s how the kitchen is doing.
          </p>
        </div>
        <Link
          href="/admin/orders"
          className="flex items-center gap-1.5 rounded-full bg-gold px-5 py-2.5 text-sm font-bold text-[#221809] transition hover:brightness-110"
        >
          All orders <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={Banknote} label="Total revenue" value={formatINR(revenue)} sub={`${list.length} orders all time`} />
        <Stat icon={TrendingUp} label="Today" value={formatINR(todayRevenue)} sub={`${today.length} orders today`} />
        <Stat icon={ClipboardList} label="Needs action" value={String(active)} sub="placed + preparing right now" />
        <Stat
          icon={ReceiptText}
          label="Avg order value"
          value={formatINR(list.length ? Math.round(revenue / list.length) : 0)}
          sub="per order"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_340px]">
        <RevenueChart days={days} />

        <div className="rounded-2xl border border-cream/10 bg-card p-5">
          <h2 className="font-display text-lg font-bold">Orders by status</h2>
          <ul className="mt-4 space-y-3">
            {[...byStatus.entries()].map(([s, n]) => (
              <li key={s}>
                <div className="flex justify-between text-sm">
                  <span className="font-semibold capitalize">
                    {s.replaceAll("_", " ")}
                  </span>
                  <span className="font-bold">{n}</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-night">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(3, (n / Math.max(1, list.length)) * 100)}%`,
                      background: STATUS_COLORS[s] ?? "#e9a319",
                    }}
                  />
                </div>
              </li>
            ))}
            {byStatus.size === 0 && (
              <li className="text-sm text-sand/55">No orders yet.</li>
            )}
          </ul>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-cream/10 bg-card p-5">
        <h2 className="font-display text-lg font-bold">Top dishes by quantity</h2>
        {topDishes.length === 0 ? (
          <p className="mt-3 text-sm text-sand/55">No sales data yet.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {topDishes.map(([name, qty], i) => (
              <li key={name} className="flex items-center gap-3">
                <span className="font-display w-6 text-lg font-black text-gold">
                  {i + 1}
                </span>
                <div className="flex-1">
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold">{name}</span>
                    <span className="font-bold text-sand/70">{qty} sold</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-night">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-chili to-gold"
                      style={{ width: `${Math.max(3, (qty / topMax) * 100)}%` }}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-4 rounded-2xl border border-cream/10 bg-card p-5">
        <h2 className="font-display text-lg font-bold">Latest reviews</h2>
        {(reviews ?? []).length === 0 ? (
          <p className="mt-3 text-sm text-sand/55">No reviews yet.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {(reviews ?? []).map((r: {
              id: string;
              menu_item_id: string;
              rating: number;
              title: string;
              body: string;
              menu_items: { name: string }[] | { name: string } | null;
            }) => (
              <li key={r.id} className="flex items-start justify-between gap-3 rounded-xl bg-night/60 p-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-sm">
                    <Star className="h-3.5 w-3.5 fill-gold text-gold" />
                    <span className="font-bold">{r.rating}</span>
                    <span className="truncate font-semibold text-sand/70">
                      {Array.isArray(r.menu_items)
                        ? r.menu_items[0]?.name ?? "Dish"
                        : r.menu_items?.name ?? "Dish"}
                    </span>
                  </p>
                  <p className="mt-1 truncate text-sm text-sand/75">
                    {r.title ? `${r.title} — ` : ""}{r.body}
                  </p>
                </div>
                <form action={deleteReviewForm}>
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="menuItemId" value={r.menu_item_id} />
                  <button
                    type="submit"
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-sand/40 transition hover:bg-chili/20 hover:text-chili"
                    aria-label="Delete review"
                    title="Delete review"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
