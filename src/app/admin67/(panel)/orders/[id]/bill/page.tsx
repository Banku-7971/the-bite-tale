import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatINR } from "@/lib/dishes";
import { DEFAULT_SETTINGS } from "@/lib/settings-shared";
import { getSiteSettings } from "@/lib/settings";
import PrintButton from "./PrintButton";

export const metadata = { title: "Bill — Admin" };

function isUuid(s: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
}

export default async function BillPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const supabase = await createClient();
  const [{ data: order }, { data: items }, settings] = await Promise.all([
    supabase.from("orders").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("order_items")
      .select("*")
      .eq("order_id", id)
      .order("created_at"),
    getSiteSettings().catch(() => DEFAULT_SETTINGS),
  ]);
  if (!order) notFound();

  const lines = items ?? [];
  const subtotal = lines.reduce((n, l) => n + l.qty * l.unit_price_inr, 0);
  // Stored at order time (source of truth). Legacy rows predate the columns:
  // fall back to the live zone rule with the flat fee.
  const distKm =
    typeof order.distance_km === "number" ? order.distance_km : null;
  const delivery =
    typeof order.delivery_fee === "number" &&
    (order.delivery_fee > 0 || distKm !== null || subtotal === 0)
      ? order.delivery_fee
      : subtotal >= settings.freeDeliveryAt || subtotal === 0
        ? 0
        : settings.deliveryFee;
  // POS bills: total_inr = subtotal − discount (stored at charge time).
  const discount = Math.max(0, Math.min(subtotal, subtotal - order.total_inr));
  const charges = typeof order.charges_inr === "number" ? order.charges_inr : 0;
  const grand = order.total_inr + charges + delivery;
  const when = new Date(order.created_at).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <div>
      <div className="no-print mb-5 flex flex-wrap items-center gap-3">
        <Link
          href="/admin67/orders"
          className="flex items-center gap-1.5 rounded-full border border-cream/20 px-4 py-2 text-sm font-semibold text-sand/90 transition hover:text-cream"
        >
          <ArrowLeft className="h-4 w-4" /> All orders
        </Link>
        <PrintButton />
      </div>

      <div className="mx-auto max-w-md">
        <div
          id="bill"
          className="overflow-hidden rounded-3xl border border-cream/20 bg-white text-[#2b2118] shadow-2xl"
        >
          {/* header */}
          <div className="bg-[#241a10] px-6 py-6 text-center text-[#faf3e6]">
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
          </div>

          {/* meta */}
          <div className="flex items-center justify-between border-b border-dashed border-[#2b2118]/20 px-6 py-3 text-xs font-bold">
            <span className="flex items-center gap-2">
              #{order.id.slice(0, 8).toUpperCase()}
              {typeof order.token_no === "number" && order.token_no > 0 && (
                <span className="rounded bg-gold/20 px-1.5 py-0.5 text-[10px] font-black text-[#8a5a00]">
                  Token #{order.token_no}
                </span>
              )}
            </span>
            <span className="uppercase">{order.status.replaceAll("_", " ")}</span>
            <span>{when}</span>
          </div>
          <div className="flex items-center justify-between border-b border-dashed border-[#2b2118]/20 px-6 py-3 text-xs font-bold">
            <span className={`rounded-full px-2.5 py-0.5 border ${(order.payment_status ?? "pending") === "paid" ? "border-lime-700/40 bg-lime-500/10 text-lime-700" : (order.payment_status ?? "pending") === "unpaid" ? "border-chili/40 bg-chili/10 text-chili" : "border-cream/20 text-sand/85"}`}>
              Payment: {(order.payment_status ?? "pending").toUpperCase()}
            </span>
            <span>{order.payment_method.toUpperCase()}</span>
          </div>
          {distKm !== null && (
            <p className="border-b border-dashed border-[#2b2118]/20 px-6 py-2 text-center text-xs font-bold text-[#77644f]">
              Delivering ~{distKm} km from the kitchen
            </p>
          )}

          {/* customer */}
          <div className="border-b border-dashed border-[#2b2118]/20 px-6 py-3 text-sm">
            <p className="font-bold">{order.customer_name}</p>
            <p className="text-[#77644f]">{order.customer_phone}</p>
            <p className="mt-1 text-[13px] leading-snug text-[#77644f]">{order.address}</p>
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
            <div className="flex justify-between text-[#77644f]">
              <span>Delivery</span>
              <span>{delivery === 0 ? "FREE" : formatINR(delivery)}</span>
            </div>
            <div className="flex justify-between pt-1 text-lg font-black">
              <span>Total</span>
              <span>{formatINR(grand)}</span>
            </div>
            <p className="pt-1 text-xs text-[#77644f]">
              Paid via {order.payment_method === "upi" ? "UPI" : "Cash on Delivery"}
              {order.payment_method === "cod" ? " — please keep change ready" : ""}
              ·{" "}
              <span className={`font-bold ${(order.payment_status ?? "pending") === "paid" ? "text-lime-700" : (order.payment_status ?? "pending") === "unpaid" ? "text-chili" : "text-sand/85"}`}>
                {(order.payment_status ?? "pending").toUpperCase()}
              </span>
            </p>
          </div>

          {/* footer */}
          <div className="bg-[#faf3e6] px-6 py-4 text-center">
            <p className="font-display text-lg font-black">Dhonnobad for ordering!</p>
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
      </div>
    </div>
  );
}
