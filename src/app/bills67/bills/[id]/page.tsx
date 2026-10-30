import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatINR } from "@/lib/dishes";
import { getSiteSettings } from "@/lib/settings";
import { DEFAULT_SETTINGS } from "@/lib/settings-shared";
import BillTools from "./BillTools";

export const metadata = { title: "Bill — POS" };

function isUuid(s: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
}

function toInt(v: string | undefined, min: number, max: number): number | null {
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

export default async function PosBillPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ print?: string; split?: string; part?: string }>;
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();

  const supabase = await createClient();

  // One parallel round: every query runs at once — items ride along as a
  // foreign-key embed on the order row (cuts a full DB round-trip).
  const [orderRes, tblRes, openRes, settingsRes] = await Promise.all([
    supabase.from("orders").select("*, order_items(*)").eq("id", id).maybeSingle(),
    supabase.from("dine_tables").select("label,seats").order("sort_order").order("label"),
    supabase
      .from("orders")
      .select("id,table_label")
      .eq("order_type", "dine_in")
      .neq("status", "cancelled")
      .neq("payment_status", "paid"),
    getSiteSettings().catch(() => null),
  ]);
  const order = orderRes.data;
  if (!order) notFound();

  const lines: {
    id?: string;
    item_name: string;
    qty: number;
    unit_price_inr: number;
    notes?: string | null;
    created_at?: string;
  }[] = order.order_items ?? [];
  lines.sort((a, b) => (a.created_at ?? "").localeCompare(b.created_at ?? ""));
  const settings = settingsRes ?? DEFAULT_SETTINGS;
  const subtotal = lines.reduce((n, l) => n + l.qty * l.unit_price_inr, 0);
  const charges = typeof order.charges_inr === "number" ? order.charges_inr : 0;
  const discount = Math.max(
    0,
    Math.min(subtotal, subtotal - order.total_inr)
  );
  const delivery = order.delivery_fee ?? 0;
  const grand = order.total_inr + charges + delivery;
  const payStatus = order.payment_status ?? "pending";
  const orderType = order.order_type ?? "delivery";
  const token =
    typeof order.token_no === "number" && order.token_no > 0 ? order.token_no : null;

  // ── split bill: ?split=N (2-10) + ?part=i renders share i of N ──
  const splitN = toInt(sp.split, 2, 10);
  const part = splitN ? toInt(sp.part, 1, splitN) : null;
  let partTotal: number | null = null;
  if (splitN && part) {
    const base = Math.floor(grand / splitN);
    partTotal = part === splitN ? grand - base * (splitN - 1) : base;
  }

  // Free dine-in tables for "Move table".
  const busyLabels = new Set(
    (openRes.data ?? [])
      .filter((o) => o.id !== id && typeof o.table_label === "string")
      .map((o) => o.table_label as string)
  );
  const freeTables = (tblRes.data ?? [])
    .filter((t) => !busyLabels.has(t.label))
    .map((t) => ({ label: t.label, seats: t.seats }));
  const tablesReady = !tblRes.error;

  const when = new Date(order.created_at).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <div className="mx-auto max-w-2xl">
      <BillTools
        orderId={id}
        payStatus={payStatus}
        cancelled={order.status === "cancelled"}
        orderType={orderType}
        tableLabel={typeof order.table_label === "string" ? order.table_label : ""}
        freeTables={freeTables}
        tablesReady={tablesReady}
        splitN={splitN}
      />

      {/* split chooser */}
      {splitN !== null && part === null && (
        <div className="no-print premium-card mt-4 p-5">
          <p className="font-display text-base font-bold">
            Split this bill {splitN} ways
          </p>
          <p className="mt-1 text-xs text-sand/90">
            Each part prints its own receipt with an equal share of{" "}
            {formatINR(grand)}. Print them one by one.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {Array.from({ length: splitN }, (_, i) => i + 1).map((i) => (
              <Link
                key={i}
                href={`/bills67/bills/${id}?split=${splitN}&part=${i}&print=1`}
                className="rounded-full bg-gold px-4 py-2 text-xs font-black text-[#221809] transition hover:brightness-110"
              >
                Part {i} of {splitN}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ── thermal receipt (only this prints) ── */}
      <div
        id="bill"
        className="mx-auto mt-4 max-w-[380px] overflow-hidden rounded-2xl bg-white font-sans text-[#2b2118] shadow-2xl"
      >
        {payStatus === "paid" && (
          <div className="border-b-2 border-dashed border-lime-700/30 bg-lime-500/10 py-1.5 text-center text-xs font-black uppercase tracking-[0.3em] text-lime-700">
            Paid
          </div>
        )}
        {splitN !== null && part !== null && (
          <div className="border-b-2 border-dashed border-gold/50 bg-gold/10 py-1.5 text-center text-xs font-black uppercase tracking-[0.3em] text-[#8a5a00]">
            Split part {part} of {splitN}
          </div>
        )}

        <div className="px-6 pt-5 text-center">
          <span className="relative mx-auto block h-16 w-16 overflow-hidden rounded-full ring-2 ring-gold/60">
            <Image src="/logo.jpg" alt="The Bite Tale logo" fill sizes="64px" className="object-cover" />
          </span>
          <p className="font-display mt-3 text-2xl font-black">The Bite Tale</p>
          <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.24em] text-gold">
            Every bite has a story
          </p>
          <p className="mt-2 text-xs text-[#a89880]">
            {settings.address} · {settings.phone}
          </p>
          {token !== null && (
            <p className="font-display mt-3 text-3xl font-black tracking-tight">
              Token #{token}
            </p>
          )}
        </div>

        {/* meta */}
        <div className="mt-3 flex items-center justify-between border-y border-dashed border-[#2b2118]/20 px-6 py-3 text-xs font-bold">
          <span>#{order.id.slice(0, 8).toUpperCase()}</span>
          <span className="uppercase">
            {orderType === "dine_in"
              ? `Dine-in${order.table_label ? ` · ${order.table_label}` : ""}`
              : orderType === "pickup"
                ? "Pickup"
                : "Delivery"}
          </span>
          <span>{when}</span>
        </div>
        <div className="flex items-center justify-between border-b border-dashed border-[#2b2118]/20 px-6 py-2.5 text-xs font-bold">
          <span
            className={`rounded-full border px-2.5 py-0.5 ${
              payStatus === "paid"
                ? "border-lime-700/40 bg-lime-500/10 text-lime-700"
                : payStatus === "unpaid"
                  ? "border-chili/40 bg-chili/10 text-chili"
                  : "border-[#2b2118]/20 text-[#77644f]"
            }`}
          >
            {payStatus.toUpperCase()}
          </span>
          <span>{order.payment_method === "upi" ? "UPI" : "CASH"}</span>
        </div>

        {/* customer */}
        <div className="border-b border-dashed border-[#2b2118]/20 px-6 py-3 text-sm">
          <p className="font-bold">{order.customer_name}</p>
          <p className="text-[#77644f]">{order.customer_phone}</p>
          {(orderType === "delivery" || (order.address ?? "").length > 0) && (
            <p className="mt-1 text-[13px] leading-snug text-[#77644f]">{order.address}</p>
          )}
          {orderType === "delivery" && order.distance_km !== null && (
            <p className="mt-0.5 text-[11px] font-bold text-[#a89880]">
              ~{order.distance_km} km
            </p>
          )}
        </div>

        {/* items */}
        <ul className="px-6 py-3">
          {lines.map((l) => (
            <li key={l.id} className="py-1 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <span>
                  <span className="font-black">{l.qty}×</span> {l.item_name}
                  <span className="text-[#77644f]"> @ {formatINR(l.unit_price_inr)}</span>
                </span>
                <span className="font-bold">{formatINR(l.qty * l.unit_price_inr)}</span>
              </div>
              {typeof l.notes === "string" && l.notes.trim() !== "" && (
                <p className="pl-5 text-[11px] font-bold italic text-[#b45309]">
                  ✎ {l.notes}
                </p>
              )}
            </li>
          ))}
        </ul>

        {/* totals */}
        <div className="space-y-1 border-t border-dashed border-[#2b2118]/20 px-6 py-3 text-sm">
          <div className="flex justify-between text-[#77644f]">
            <span>Subtotal</span>
            <span>{formatINR(subtotal)}</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between text-lime-700">
              <span>Discount</span>
              <span>−{formatINR(discount)}</span>
            </div>
          )}
          {charges > 0 && (
            <div className="flex justify-between text-[#77644f]">
              <span>Packing / service</span>
              <span>+{formatINR(charges)}</span>
            </div>
          )}
          {delivery > 0 ? (
            <div className="flex justify-between text-[#77644f]">
              <span>Delivery</span>
              <span>+{formatINR(delivery)}</span>
            </div>
          ) : orderType === "delivery" ? (
            <div className="flex justify-between text-[#77644f]">
              <span>Delivery</span>
              <span className="font-bold">FREE</span>
            </div>
          ) : null}
          <div className="flex justify-between pt-1 text-lg font-black">
            <span>
              {partTotal !== null ? `Share ${part} of ${splitN}` : "Total"}
            </span>
            <span>{formatINR(partTotal !== null ? partTotal : grand)}</span>
          </div>
          {partTotal !== null && (
            <p className="text-center text-[11px] font-bold text-[#77644f]">
              Full bill {formatINR(grand)} split {splitN} ways
            </p>
          )}
        </div>

        {order.status === "cancelled" && order.cancel_reason && (
          <div className="mx-6 mb-3 rounded-xl border-2 border-dashed border-chili/50 bg-chili/10 px-3 py-2 text-center text-xs font-black uppercase tracking-widest text-chili">
            Cancelled — {order.cancel_reason}
          </div>
        )}

        {/* footer */}
        <div className="bg-[#faf3e6] px-6 py-4 text-center">
          <p className="font-display text-lg font-black">
            {orderType === "dine_in" ? "Dhonnobad for dining in!" : "Dhonnobad for ordering!"}
          </p>
          <p className="mt-1 text-xs text-[#77644f]">
            Made with fire in Kolkata · No GST charged
            {settings.fssai ? (
              <>
                <br />
                FSSAI Lic. No.: {settings.fssai}
              </>
            ) : null}
          </p>
          <div
            aria-hidden="true"
            className="mx-auto mt-3 h-8 w-48 opacity-70"
            style={{
              background:
                "repeating-linear-gradient(90deg, #2b2118 0 2px, transparent 2px 5px)",
            }}
          />
        </div>
      </div>

      <div className="no-print mt-4 text-center">
        <Link
          href="/bills67/bills"
          className="text-xs font-bold text-sand/90 transition hover:text-sand"
        >
          ← Back to bills
        </Link>
      </div>
    </div>
  );
}
