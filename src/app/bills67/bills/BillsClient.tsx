"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  Ban,
  Bike,
  Loader2,
  Printer,
  ReceiptText,
  Search,
  Share2,
  ShoppingBag,
  Utensils,
} from "lucide-react";
import { formatINR } from "@/lib/dishes";
import { cancelBill } from "../actions";
import { updateOrderPaymentStatus } from "@/app/admin67/(panel)/orders/actions";

export type BillRow = {
  id: string;
  created_at: string;
  customer_name: string;
  customer_phone: string;
  total_inr: number;
  delivery_fee: number;
  charges_inr: number;
  discount_inr: number;
  payment_method: string;
  payment_status: string;
  status: string;
  order_type: string;
  table_label: string | null;
  cancel_reason: string | null;
  token_no: number | null;
  items: { name: string; qty: number }[];
};

type Filters = {
  date: string;
  all: boolean;
  payment: string;
  status: string;
  phone: string;
};

const PAY_PILL: Record<string, string> = {
  pending: "bg-cream/10 text-sand/85",
  paid: "bg-lime-500/15 text-lime-700",
  unpaid: "bg-chili/15 text-chili",
};

const STATUS_PILL: Record<string, string> = {
  placed: "bg-gold/15 text-gold",
  preparing: "bg-chili/15 text-chili",
  out_for_delivery: "bg-sky-400/15 text-sky-700",
  delivered: "bg-lime-500/15 text-lime-700",
  cancelled: "bg-cream/10 text-sand/90",
};

const TYPE_ICON = { dine_in: Utensils, delivery: Bike, pickup: ShoppingBag } as const;

export default function BillsClient({
  rows,
  dbReady,
  filters,
  today,
}: {
  rows: BillRow[];
  dbReady: boolean;
  filters: Filters;
  today: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [phone, setPhone] = useState(filters.phone);

  function go(next: Partial<Filters>) {
    const f = { ...filters, ...next };
    const q = new URLSearchParams();
    if (f.all) q.set("all", "1");
    else if (f.date) q.set("date", f.date);
    if (f.payment !== "all") q.set("payment", f.payment);
    if (f.status !== "all") q.set("status", f.status);
    if (f.phone) q.set("phone", f.phone);
    router.push(`/bills67/bills${q.toString() ? `?${q}` : ""}`);
  }

  function setPayment(id: string, ps: string) {
    setBusyId(id);
    startTransition(async () => {
      await updateOrderPaymentStatus(id, ps);
      setBusyId(null);
      router.refresh();
    });
  }

  function voidBill(id: string) {
    const reason = window.prompt("Reason for voiding this bill? (e.g. wrong entry, customer cancelled)");
    if (reason === null) return;
    if (reason.trim().length < 4) {
      window.alert("Write a short reason (min 4 characters).");
      return;
    }
    setBusyId(id);
    startTransition(async () => {
      const res = await cancelBill(id, reason);
      setBusyId(null);
      if (!res.ok) window.alert(res.error ?? "Could not cancel.");
      router.refresh();
    });
  }

  const unsettled = rows.filter(
    (r) => r.status !== "cancelled" && r.payment_status !== "paid"
  );
  const collected = rows
    .filter((r) => r.status !== "cancelled" && r.payment_status === "paid")
    .reduce(
      (n, r) => n + r.total_inr + r.charges_inr + r.delivery_fee,
      0
    );

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-black text-gold">Bills</h1>
          <p className="mt-1 text-sm text-sand/85">
            {rows.length} bills {filters.all ? "Â· all dates" : `Â· ${filters.date || today}`}{" "}
            Â· {unsettled.length} unsettled Â· {formatINR(collected)} collected
          </p>
        </div>
        <Link
          href="/bills67"
          className="rounded-full bg-gold px-4 py-2 text-sm font-bold text-[#221809] transition hover:brightness-110"
        >
          + New bill
        </Link>
      </div>

      {!dbReady && (
        <div className="mt-4 rounded-2xl border border-chili/40 bg-chili/10 px-4 py-3 text-sm font-semibold text-chili">
          Some POS fields are missing â€” run supabase/bills67.sql in the SQL Editor.
        </div>
      )}

      {/* filters */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        {!filters.all && (
          <input
            type="date"
            value={filters.date}
            onChange={(e) => go({ date: e.target.value })}
            className="rounded-full border border-cream/15 bg-white/5 px-4 py-2 text-xs font-bold text-cream outline-none focus:border-gold/60"
          />
        )}
        <button
          onClick={() => go({ all: !filters.all, date: filters.date || today })}
          aria-pressed={filters.all}
          className={`rounded-full px-4 py-2 text-xs font-bold transition ${
            filters.all
              ? "bg-gold text-[#221809]"
              : "border border-cream/15 text-sand/90 hover:text-cream"
          }`}
        >
          All dates
        </button>
        <select
          value={filters.payment}
          onChange={(e) => go({ payment: e.target.value })}
          className="rounded-full border border-cream/15 bg-white/5 px-4 py-2 text-xs font-bold text-sand/90 outline-none focus:border-gold/60"
        >
          <option value="all">All payments</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
          <option value="unpaid">Unpaid</option>
        </select>
        <select
          value={filters.status}
          onChange={(e) => go({ status: e.target.value })}
          className="rounded-full border border-cream/15 bg-white/5 px-4 py-2 text-xs font-bold text-sand/90 outline-none focus:border-gold/60"
        >
          <option value="all">All statuses</option>
          <option value="live">Live (placed/preparing/out)</option>
          <option value="cancelled">Cancelled only</option>
        </select>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sand/85" />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && go({ phone })}
            inputMode="numeric"
            placeholder="Phoneâ€¦"
            className="w-36 rounded-full border border-cream/15 bg-white/5 py-2 pl-9 pr-3 text-xs font-bold text-cream placeholder:text-sand/60 outline-none focus:border-gold/60"
          />
        </div>
        <button
          onClick={() => go({ phone })}
          className="rounded-full border border-cream/15 px-4 py-2 text-xs font-bold text-sand/90 transition hover:text-cream"
        >
          Search
        </button>
      </div>

      {/* list */}
      {rows.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dashed border-cream/15 p-10 text-center text-sm text-sand/85">
          No bills match these filters.
        </p>
      ) : (
        <ul className="mt-4 space-y-2">
          {rows.map((b) => {
            const Icon = TYPE_ICON[b.order_type as keyof typeof TYPE_ICON] ?? Bike;
            const grand = b.total_inr + b.charges_inr + b.delivery_fee;
            return (
              <li
                key={b.id}
                className={`premium-card flex flex-wrap items-center gap-x-4 gap-y-2 p-3.5 ${
                  b.status === "cancelled" ? "opacity-60" : ""
                }`}
              >
                <div className="min-w-[190px] flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-sand/90">
                      #{b.id.slice(0, 8).toUpperCase()}
                    </span>
                    {b.token_no !== null && (
                      <span className="rounded bg-gold/15 px-1.5 py-0.5 text-[10px] font-black text-gold">
                        #{b.token_no}
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${STATUS_PILL[b.status] ?? STATUS_PILL.placed}`}
                    >
                      {b.status.replaceAll("_", " ")}
                    </span>
                    {b.table_label && (
                      <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-bold text-gold">
                        {b.table_label}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 truncate text-sm font-bold text-cream">
                    <Link
                      href={`/bills67/bills/${b.id}`}
                      className="underline decoration-sand/40 decoration-2 underline-offset-4 transition hover:text-gold hover:decoration-gold"
                      title="Open this bill"
                    >
                      {b.customer_name}
                    </Link>{" "}
                    <span className="font-normal text-sand/85">Â· {b.customer_phone}</span>
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-sand/90">
                    {b.items.map((i) => `${i.qty}Ã— ${i.name}`).join(", ") || "â€”"}
                  </p>
                  {b.cancel_reason && (
                    <p className="mt-0.5 text-[11px] font-bold text-chili">
                      Voided: {b.cancel_reason}
                    </p>
                  )}
                </div>

                <div className="text-right">
                  <p className="font-display text-lg font-black text-gold">
                    {formatINR(grand)}
                  </p>
                  <p className="flex items-center justify-end gap-1 text-[11px] font-bold text-sand/90">
                    <Icon className="h-3 w-3" />
                    {b.order_type.replaceAll("_", "-")} Â·{" "}
                    {new Date(b.created_at).toLocaleTimeString("en-IN", {
                      hour: "numeric",
                      minute: "2-digit",
                    })}{" "}
                    Â· {b.payment_method.toUpperCase()}
                  </p>
                </div>

                <span
                  className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${PAY_PILL[b.payment_status] ?? PAY_PILL.pending}`}
                >
                  {b.payment_status.toUpperCase()}
                </span>

                <div className="flex items-center gap-1.5">
                  <select
                    value=""
                    disabled={busyId === b.id}
                    onChange={(e) => e.target.value && setPayment(b.id, e.target.value)}
                    aria-label={`Settle ${b.id.slice(0, 8).toUpperCase()}`}
                    className="rounded-full border border-cream/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-bold text-sand/90 outline-none focus:border-gold/60 disabled:opacity-50"
                  >
                    <option value="">Settleâ€¦</option>
                    <option value="paid">Paid</option>
                    <option value="pending">Pending</option>
                    <option value="unpaid">Unpaid</option>
                  </select>
                  <Link
                    href={`/bills67/bills/${b.id}?share=1`}
                    className="flex items-center gap-1 rounded-full border border-cream/15 px-2.5 py-1.5 text-[11px] font-bold text-sand/90 transition hover:border-gold/50 hover:bg-gold/10 hover:text-gold"
                    title="Share bill photo (WhatsApp etc.)"
                  >
                    <Share2 className="h-3 w-3" />
                  </Link>
                  <Link
                    href={`/bills67/bills/${b.id}`}
                    className="flex items-center gap-1 rounded-full border border-gold/40 px-3 py-1.5 text-[11px] font-bold text-gold transition hover:bg-gold/10"
                  >
                    <Printer className="h-3 w-3" /> Print
                  </Link>
                  {b.status !== "cancelled" && (
                    <button
                      onClick={() => voidBill(b.id)}
                      disabled={busyId === b.id}
                      className="flex items-center gap-1 rounded-full border border-cream/15 px-2.5 py-1.5 text-[11px] font-bold text-sand/85 transition hover:border-chili/50 hover:text-chili disabled:opacity-50"
                    >
                      <Ban className="h-3 w-3" /> Void
                    </button>
                  )}
                  {busyId === b.id && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-gold" />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-4 flex items-center gap-1.5 text-[11px] text-sand/85">
        <ReceiptText className="h-3 w-3" /> Bills are priced by the database â€”
        the POS can never invent a total.
      </p>
    </div>
  );
}
