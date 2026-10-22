import Link from "next/link";
import { ArrowRight, LogIn, PackageOpen, Truck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatINR } from "@/lib/dishes";

export const metadata = { title: "My orders — The Bite Tale" };

// Depends on the signed-in user — never static.
export const instant = false;

const STATUS_STYLES: Record<string, string> = {
  placed: "bg-gold/15 text-gold",
  preparing: "bg-chili/15 text-chili",
  out_for_delivery: "bg-sky-500/15 text-sky-700",
  delivered: "bg-leaf/15 text-leaf",
  cancelled: "bg-cream/10 text-sand",
};

const STATUS_LABELS: Record<string, string> = {
  placed: "Order placed",
  preparing: "In the kitchen",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default async function MyOrdersPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
        <PackageOpen className="mx-auto h-14 w-14 text-sand/40" strokeWidth={1.5} />
        <h1 className="font-display mt-5 text-3xl font-black">Your order history</h1>
        <p className="mt-3 text-sand/70">
          Log in to see every order you have placed with us.
        </p>
        <Link
          href="/login?next=/orders"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-gold px-7 py-3 font-bold text-[#221809] transition hover:brightness-110"
        >
          <LogIn className="h-4 w-4" /> Log in
        </Link>
      </div>
    );
  }

  const { data: rows } = await supabase
    .from("orders")
    .select(
      "id,total_inr,delivery_fee,status,payment_method,created_at,address,distance_km"
    )
    .order("created_at", { ascending: false })
    .limit(50);

  const { data: lineRows } = await supabase
    .from("order_items")
    .select("order_id,item_name,qty,unit_price_inr");

  const byOrder = new Map<string, { item_name: string; qty: number; unit_price_inr: number }[]>();
  for (const l of lineRows ?? []) {
    const arr = byOrder.get(l.order_id) ?? [];
    arr.push({
      item_name: l.item_name,
      qty: l.qty,
      unit_price_inr: l.unit_price_inr,
    });
    byOrder.set(l.order_id, arr);
  }

  const orders = rows ?? [];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold">
        Your account
      </p>
      <h1 className="font-display mt-2 text-4xl font-black">My orders</h1>

      {orders.length === 0 ? (
        <div className="premium-card mt-8 p-12 text-center">
          <PackageOpen className="mx-auto h-12 w-12 text-sand/40" strokeWidth={1.5} />
          <p className="font-display mt-4 text-xl font-bold">No orders yet</p>
          <p className="mt-2 text-sm text-sand/60">
            Your first thali is waiting. Pick a bowl, a sandwich or a bowl of
            maggie.
          </p>
          <Link
            href="/shop"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-gold px-7 py-3 text-sm font-bold text-[#221809] transition hover:brightness-110"
          >
            Browse the menu <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <ul className="mt-8 space-y-4">
          {orders.map((o) => {
            const items = byOrder.get(o.id) ?? [];
            const delivery =
              typeof o.delivery_fee === "number" ? o.delivery_fee : 0;
            const grand = o.total_inr + delivery;
            return (
              <li key={o.id} className="premium-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs font-bold tracking-wider text-sand/60">
                      #{o.id.slice(0, 8).toUpperCase()}
                    </p>
                    <p className="mt-1 text-xs text-sand/55">
                      {new Date(o.created_at).toLocaleString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      STATUS_STYLES[o.status] ?? "bg-cream/10 text-sand"
                    }`}
                  >
                    {STATUS_LABELS[o.status] ?? o.status}
                  </span>
                </div>

                {items.length > 0 && (
                  <ul className="mt-4 space-y-1.5 border-t border-cream/10 pt-4 text-sm">
                    {items.map((l, i) => (
                      <li key={i} className="flex justify-between gap-3">
                        <span className="text-sand/80">
                          <span className="font-bold text-cream">{l.qty}×</span>{" "}
                          {l.item_name}
                        </span>
                        <span className="whitespace-nowrap font-semibold">
                          {formatINR(l.qty * l.unit_price_inr)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-cream/10 pt-4">
                  <p className="flex items-center gap-2 text-xs text-sand/60">
                    <Truck className="h-3.5 w-3.5" />
                    {o.payment_method === "upi" ? "UPI on delivery" : "Cash on delivery"}
                    {typeof o.distance_km === "number" && o.distance_km !== null
                      ? ` · ~${o.distance_km} km away`
                      : ""}
                  </p>
                  <p className="font-display text-lg font-black text-gold">
                    {formatINR(grand)}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
