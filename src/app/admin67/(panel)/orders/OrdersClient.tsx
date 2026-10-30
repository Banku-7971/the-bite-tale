"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import {
  ChevronDown,
  Loader2,
  Phone,
  ReceiptText,
  TriangleAlert,
} from "lucide-react";
import { formatINR } from "@/lib/dishes";
import { updateOrderPaymentStatus, updateOrderStatus } from "./actions";

export type AdminOrder = {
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
  items: { item_name: string; qty: number; unit_price_inr: number }[];
};

const FILTERS = ["all", "placed", "preparing", "out_for_delivery", "delivered", "cancelled"];

const PILL: Record<string, string> = {
  placed: "bg-gold/15 text-gold",
  preparing: "bg-chili/15 text-chili",
  out_for_delivery: "bg-sky-400/15 text-sky-700",
  delivered: "bg-lime-500/15 text-lime-700",
  cancelled: "bg-cream/10 text-sand/85",
};

const PAY_PILL: Record<string, string> = {
  pending: "bg-cream/10 text-sand/85",
  paid: "bg-lime-500/15 text-lime-700",
  unpaid: "bg-chili/15 text-chili",
};

export default function OrdersClient({ orders }: { orders: AdminOrder[] }) {
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [pendingPayId, setPendingPayId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ id: string; text: string } | null>(null);
  const [, startTransition] = useTransition();

  const filtered = useMemo(
    () => (filter === "all" ? orders : orders.filter((o) => o.status === filter)),
    [orders, filter]
  );

  function setStatus(id: string, status: string) {
    setPendingId(id);
    setNotice(null);
    startTransition(async () => {
      const res = await updateOrderStatus(id, status);
      setPendingId(null);
      if (!res.ok) {
        setNotice({ id, text: res.error ?? "Could not update that order." });
      }
    });
  }

  function setPaymentStatus(id: string, paymentStatus: string) {
    setPendingPayId(id);
    setNotice(null);
    startTransition(async () => {
      const res = await updateOrderPaymentStatus(id, paymentStatus);
      setPendingPayId(null);
      if (!res.ok) {
        setNotice({ id, text: res.error ?? "Could not update payment." });
      }
    });
  }

  return (
    <div>
      <div className="nice-scroll flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold capitalize transition ${
              filter === f
                ? "bg-gold text-[#221809]"
                : "border border-cream/15 text-sand/90 hover:text-cream"
            }`}
          >
            {f === "all" ? `All (${orders.length})` : f.replaceAll("_", " ")}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-cream/15 p-10 text-center text-sm text-sand/85">
          No orders in this bucket.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {filtered.map((o) => {
            const delivery = o.delivery_fee ?? 0;
            const grand = o.total_inr + delivery;
            return (
              <li key={o.id} className="premium-card p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${PILL[o.status] ?? PILL.placed}`}>
                    {o.status.replaceAll("_", " ")}
                  </span>
                  <span className="text-sm font-bold">{o.customer_name}</span>
                  <a
                    href={`tel:${o.customer_phone}`}
                    className="flex items-center gap-1 text-sm text-sand/85 transition hover:text-gold"
                    aria-label={`Call ${o.customer_name} on ${o.customer_phone}`}
                  >
                    <Phone className="h-3.5 w-3.5" /> {o.customer_phone}
                  </a>
                  <span className="ml-auto font-display text-xl font-bold text-gold">
                    {formatINR(grand)}
                  </span>
                </div>

                <p className="mt-2 text-sm text-sand/85">{o.address}</p>
                <p className="mt-1 text-xs text-sand/85">
                  #{o.id.slice(0, 8).toUpperCase()} Â·{" "}
                  {new Date(o.created_at).toLocaleString("en-IN", {
                    day: "numeric",
                    month: "short",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                  Â· {o.payment_method.toUpperCase()}
                  Â·{" "}
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${PAY_PILL[o.payment_status] ?? PAY_PILL.pending}`}>
                    {o.payment_status ?? "pending"}
                  </span>
                  {o.order_type === "dine_in" && (
                    <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-bold text-gold">
                      Dine-in{o.table_label ? ` Â· ${o.table_label}` : ""}
                    </span>
                  )}
                  {o.order_type === "pickup" && (
                    <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-bold text-gold">
                      Pickup
                    </span>
                  )}
                  {delivery > 0 ? ` Â· +${formatINR(delivery)} delivery` : " Â· FREE delivery"}
                  {o.distance_km !== null && ` Â· ~${o.distance_km} km`}
                </p>

                {notice?.id === o.id && (
                  <p
                    role="alert"
                    className="mt-3 flex items-start gap-2 rounded-xl border border-chili/50 bg-chili/10 px-3.5 py-2.5 text-xs font-semibold text-chili"
                  >
                    <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    {notice.text}
                  </p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setOpen(open === o.id ? null : o.id)}
                    aria-expanded={open === o.id}
                    className="flex items-center gap-1 rounded-full border border-cream/15 px-3.5 py-1.5 text-xs font-bold text-sand/90 transition hover:text-cream"
                  >
                    {o.items.length} items
                    <ChevronDown className={`h-3.5 w-3.5 transition ${open === o.id ? "rotate-180" : ""}`} />
                  </button>
                  <select
                    value=""
                    disabled={pendingId === o.id}
                    onChange={(e) => {
                      if (e.target.value) setStatus(o.id, e.target.value);
                    }}
                    className="rounded-full border border-gold/40 bg-[#faf3e6] px-3.5 py-1.5 text-xs font-bold text-gold outline-none disabled:opacity-50"
                    aria-label={`Update status for order ${o.id.slice(0, 8).toUpperCase()}`}
                  >
                    <option value="">Move toâ€¦</option>
                    {FILTERS.slice(1)
                      .filter((s) => s !== o.status)
                      .map((s) => (
                        <option key={s} value={s}>
                          {s.replaceAll("_", " ")}
                        </option>
                      ))}
                  </select>
                  <div className="flex items-center gap-1">
                    {["pending", "paid", "unpaid"].map((ps) => (
                      <button
                        key={ps}
                        onClick={() => setPaymentStatus(o.id, ps)}
                        disabled={pendingPayId === o.id}
                        className={`rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                          o.payment_status === ps
                            ? "border-gold bg-gold/10 text-gold"
                            : "border-cream/20 text-sand/90"
                        } ${pendingPayId === o.id ? "opacity-50" : ""}`}
                      >
                        {ps.charAt(0).toUpperCase() + ps.slice(1)}
                      </button>
                    ))}
                  </div>
                  <Link
                    href={`/admin67/orders/${o.id}/bill`}
                    className="flex items-center gap-1 rounded-full border border-cream/20 px-3.5 py-1.5 text-xs font-bold text-sand/90 transition hover:border-gold/60 hover:text-gold"
                  >
                    <ReceiptText className="h-3.5 w-3.5" /> Bill
                  </Link>
                  {pendingId === o.id && <Loader2 className="h-4 w-4 animate-spin text-gold" />}
                  {pendingPayId === o.id && (
                    <Loader2 className="h-4 w-4 animate-spin text-gold" />
                  )}
                </div>

                {open === o.id && (
                  <ul className="mt-3 space-y-1.5 border-t border-cream/10 pt-3 text-sm">
                    {o.items.map((it, i) => (
                      <li key={i} className="flex justify-between gap-3">
                        <span className="text-sand/90">
                          <span className="font-bold text-cream">{it.qty}Ã—</span> {it.item_name}
                        </span>
                        <span className="font-semibold">{formatINR(it.unit_price_inr * it.qty)}</span>
                      </li>
                    ))}
                    <li className="flex justify-between gap-3 border-t border-cream/10 pt-1.5 font-bold">
                      <span>Total</span>
                      <span className="text-gold">{formatINR(grand)}</span>
                    </li>
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
