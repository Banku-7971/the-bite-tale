"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ArrowLeft, Bell, Phone, Timer } from "lucide-react";
import { formatINR } from "@/lib/dishes";

type KotOrder = {
  id: string;
  customer_name: string;
  customer_phone: string;
  address: string;
  total_inr: number;
  delivery_fee: number;
  payment_method: string;
  payment_status: string;
  status: string;
  created_at: string;
  distance_km: number | null;
  order_type: string;
  table_label: string | null;
  token_no: number | null;
  items: { item_name: string; qty: number; unit_price_inr: number; notes: string | null }[];
};

const STATUS_PILL: Record<string, string> = {
  placed: "bg-gold/15 text-gold border border-gold/40",
  preparing: "bg-chili/15 text-chili border border-chili/40",
  out_for_delivery: "bg-sky-400/15 text-sky-700 border border-sky-400/40",
  delivered: "bg-lime-500/15 text-lime-700 border border-lime-500/40",
  cancelled: "bg-cream/10 text-sand/85 border border-cream/20",
};

export default function KotClient({
  orders,
}: {
  orders: KotOrder[];
}) {
  const router = useRouter();
  const activeOrders = orders.filter(
    (o) => o.status === "placed" || o.status === "preparing"
  );

  useEffect(() => {
    // Auto-refresh every 20 seconds so new orders pop onto the kitchen screen.
    // router.refresh() re-runs the server page and streams fresh tickets.
    const t = setInterval(() => router.refresh(), 20000);
    return () => clearInterval(t);
  }, [router]);

  const minsAgo = (iso: string) => {
    const d = Date.now() - new Date(iso).getTime();
    const m = Math.floor(d / 60000);
    return m < 1 ? "just now" : `${m} min ago`;
  };

  const byMinute = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-black text-gold">
            Kitchen tickets
          </h1>
          <p className="mt-1 text-sm text-sand/85">
            Orders waiting to cook Â· auto-refreshes every 20s
          </p>
        </div>
        <Link
          href="/admin67/orders"
          className="flex items-center gap-1.5 rounded-full border border-cream/20 px-4 py-2 text-sm font-semibold text-sand/90 transition hover:text-cream"
        >
          <ArrowLeft className="h-4 w-4" /> All orders
        </Link>
      </div>

      {activeOrders.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-cream/15 p-16 text-center text-sm text-sand/85">
          <Bell className="mx-auto mb-3 h-10 w-10 text-sand/85" />
          <p className="font-bold">Kitchen is clear</p>
          <p className="mt-1 text-xs text-sand/90">
            No orders waiting to be cooked.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {activeOrders.map((o) => {
            const grand = o.total_inr + (o.delivery_fee ?? 0);
            return (
              <div
                key={o.id}
                className="rounded-3xl border-2 border-cream/20 bg-white p-5 shadow-xl relative overflow-hidden"
              >
                {/* priority stripe */}
                <div
                  className={`absolute top-0 left-0 right-0 h-2 ${
                    o.status === "placed"
                      ? "bg-gold"
                      : "bg-chili"
                  }`}
                />
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border ${STATUS_PILL[o.status] ?? STATUS_PILL.placed}`}
                    >
                      {o.status.replaceAll("_", " ").toUpperCase()}
                    </span>
                    {o.token_no !== null && (
                      <span className="rounded-lg bg-gold px-2 py-0.5 text-xs font-black text-[#221809]">
                        Token #{o.token_no}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-bold text-sand/90">
                    #{o.id.slice(0, 6).toUpperCase()}
                  </span>
                  <span className="ml-auto text-[10px] font-bold text-sand/90">
                    {minsAgo(o.created_at)}
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-bold text-[#2b2118]">
                      {o.customer_name}
                    </span>
                    <a
                      href={`tel:${o.customer_phone}`}
                      className="text-xs font-bold text-gold transition hover:underline"
                    >
                      <Phone className="h-3 w-3 shrink-0" /> {o.customer_phone}
                    </a>
                  </div>
                  <p className="text-xs text-[#77644f] leading-relaxed">
                    {o.address}
                  </p>
                  {o.order_type === "dine_in" && o.table_label && (
                    <p className="text-xs font-black uppercase tracking-wider text-gold">
                      Dine-in Â· Table {o.table_label}
                    </p>
                  )}
                  {o.order_type === "pickup" && (
                    <p className="text-xs font-black uppercase tracking-wider text-gold">
                      Pickup at counter
                    </p>
                  )}
                  {o.distance_km !== null && (
                    <p className="text-[10px] font-bold text-sand/90">
                      ~{o.distance_km} km Â· {formatINR(o.delivery_fee ?? 0)} delivery
                    </p>
                  )}

                  {/* items - big and clear for the kitchen */}
                  <ul className="mt-2 space-y-1.5">
                    {o.items.map((it) => (
                      <li key={it.item_name + it.qty} className="border-b border-[#2b2118]/10 pb-1 last:border-0">
                        <div className="flex items-baseline gap-2">
                          <span className="font-black text-lg text-[#2b2118]">
                            {it.qty}Ã—
                          </span>
                          <span className="text-sm font-bold text-[#2b2118] truncate">
                            {it.item_name}
                          </span>
                          <span className="text-xs font-bold text-gold">
                            {formatINR(it.unit_price_inr * it.qty)}
                          </span>
                        </div>
                        {it.notes && (
                          <p className="pl-8 text-[11px] font-black uppercase tracking-wide text-[#b45309]">
                            âœŽ {it.notes}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>

                  <div className="mt-3 border-t border-[#2b2118]/10 pt-2 flex items-center justify-between">
                    <span className="text-xs font-bold text-sand/85">Total</span>
                    <span className="font-black text-xl text-gold">
                      {formatINR(grand)}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center gap-2 text-[10px] font-bold text-sand/90">
                    <Timer className="h-3.5 w-3.5 shrink-0" />
                    <span>{byMinute(o.created_at)}</span>
                    <span className="ml-auto">
                      {o.payment_method.toUpperCase()} Â·
                      <span className={`font-bold ${o.payment_status === "paid" ? "text-lime-700" : "text-chili"}`}>
                        {(o.payment_status ?? "pending").toUpperCase()}
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
