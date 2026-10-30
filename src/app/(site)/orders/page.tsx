import Link from "next/link";
import { ArrowRight, Ban, CheckCircle2, ChefHat, PackageOpen, Phone, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { formatINR } from "@/lib/dishes";
import LiveRefresh from "./LiveRefresh";

export const metadata = { title: "My orders â€” The Bite Tale" };

// Depends on the looked-up phone â€” never static.
export const instant = false;

type TrackedItem = { name: string; qty: number; price: number };

type Tracked = {
  id: string;
  created_at: string;
  status: string;
  order_type: string;
  table_label: string | null;
  token_no: number | null;
  customer_name: string;
  total_inr: number;
  charges_inr: number;
  delivery_fee: number;
  payment_method: string;
  payment_status: string;
  distance_km: number | null;
  cancel_reason: string | null;
  items: TrackedItem[];
};

// Status â†’ step index on the progress track.
const STEP_INDEX: Record<string, number> = {
  placed: 0,
  preparing: 1,
  out_for_delivery: 2,
  delivered: 3,
};

const STEP_LABELS: Record<string, string[]> = {
  delivery: ["Placed", "In the kitchen", "Out for delivery", "Delivered"],
  pickup: ["Placed", "In the kitchen", "Ready for pickup", "Picked up"],
  dine_in: ["Placed", "In the kitchen", "At your table", "Served"],
};

function Stepper({ status, orderType }: { status: string; orderType: string }) {
  const labels = STEP_LABELS[orderType] ?? STEP_LABELS.delivery;
  const cur = STEP_INDEX[status] ?? 0;
  return (
    <ol className="flex items-center gap-1.5">
      {labels.map((label, i) => {
        const done = i < cur || status === "delivered";
        const active = i === cur && status !== "delivered";
        return (
          <li key={label} className="flex min-w-0 flex-1 flex-col items-center gap-1">
            <span className="flex w-full items-center">
              <span
                className={`h-1 flex-1 rounded-full ${
                  i === 0 ? "opacity-0" : done || active || status === "delivered" ? "bg-gold" : "bg-cream/15"
                }`}
              />
              <span
                className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[9px] font-black ${
                  done
                    ? "bg-leaf text-white"
                    : active
                      ? "bg-gold text-[#221809]"
                      : "bg-cream/15 text-sand/90"
                }`}
              >
                {done ? "âœ“" : i + 1}
              </span>
              <span
                className={`h-1 flex-1 rounded-full ${
                  i === labels.length - 1 ? "opacity-0" : i < cur || status === "delivered" ? "bg-gold" : "bg-cream/15"
                }`}
              />
            </span>
            <span
              className={`max-w-full truncate text-[9px] font-bold uppercase tracking-wide ${
                done || active ? "text-gold" : "text-sand/85"
              }`}
            >
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export default async function MyOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ phone?: string }>;
}) {
  const sp = await searchParams;
  const phone =
    typeof sp.phone === "string" ? sp.phone.replace(/\D/g, "").slice(-10) : "";
  const valid = /^[6-9][0-9]{9}$/.test(phone);

  let rows: Tracked[] = [];
  let error: string | null = null;
  if (valid) {
    const supabase = await createClient();
    const { data, error: rpcError } = await supabase.rpc("track_orders", {
      p_phone: phone,
    });
    if (rpcError) {
      error = /PGRST202|42883|does not exist/i.test(rpcError.message)
        ? "Live tracking needs the latest database update â€” run supabase/bills67.sql in the SQL Editor."
        : "Could not load your orders. Please try again.";
    } else {
      rows = (Array.isArray(data) ? data : []) as Tracked[];
    }
  }

  const live = rows.filter(
    (o) => o.status === "placed" || o.status === "preparing" || o.status === "out_for_delivery"
  );
  const past = rows.filter((o) => !live.includes(o));

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold">
        Order tracking
      </p>
      <h1 className="font-display mt-2 text-4xl font-black">My orders</h1>
      <p className="mt-2 text-sm text-sand/85">
        Every order on your number â€” past and live, straight from the kitchen.
      </p>

      {/* phone lookup */}
      <form action="/orders" className="mt-6 flex gap-2">
        <label className="flex flex-1 items-center gap-2.5 rounded-full border border-cream/15 bg-card px-5 py-3 focus-within:border-gold/60">
          <Phone className="h-4 w-4 shrink-0 text-sand/90" />
          <span className="sr-only">Mobile number</span>
          <input
            name="phone"
            defaultValue={phone}
            inputMode="numeric"
            maxLength={14}
            required
            placeholder="Your mobile number"
            className="w-full bg-transparent text-sm outline-none placeholder:text-sand/65"
          />
        </label>
        <button
          type="submit"
          className="flex shrink-0 items-center gap-2 rounded-full bg-gold px-6 py-3 text-sm font-bold text-[#221809] transition hover:brightness-110"
        >
          <Search className="h-4 w-4" strokeWidth={2.5} /> Find
        </button>
      </form>

      {error && (
        <p className="mt-5 rounded-xl border border-chili/50 bg-chili/10 px-4 py-3 text-sm font-semibold text-chili">
          {error}
        </p>
      )}

      {!valid && !error && (
        <div className="premium-card mt-8 p-10 text-center">
          <PackageOpen className="mx-auto h-12 w-12 text-sand/85" strokeWidth={1.5} />
          <p className="font-display mt-4 text-xl font-bold">
            Enter the number you ordered with
          </p>
          <p className="mt-2 text-sm text-sand/85">
            No password needed â€” your orders live on your phone number. You&apos;ll
            see live status the moment the kitchen starts cooking.
          </p>
        </div>
      )}

      {valid && rows.length === 0 && !error && (
        <div className="premium-card mt-8 p-10 text-center">
          <PackageOpen className="mx-auto h-12 w-12 text-sand/85" strokeWidth={1.5} />
          <p className="font-display mt-4 text-xl font-bold">
            No orders on this number yet
          </p>
          <Link
            href="/shop"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-gold px-7 py-3 text-sm font-bold text-[#221809] transition hover:brightness-110"
          >
            Browse the menu <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {rows.length > 0 && (
        <LiveRefresh>
          <p className="mt-6 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-sand/90">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-leaf opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-leaf" />
            </span>
            Live â€” updates automatically
          </p>

          {/* live now */}
          {live.length > 0 && (
            <section className="mt-3 space-y-4">
              {live.map((o) => (
                <OrderCard key={o.id} o={o} />
              ))}
            </section>
          )}

          {/* history */}
          {past.length > 0 && (
            <section className="mt-8">
              <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-sand/90">
                Earlier orders
              </h2>
              <div className="mt-3 space-y-4">
                {past.map((o) => (
                  <OrderCard key={o.id} o={o} />
                ))}
              </div>
            </section>
          )}
        </LiveRefresh>
      )}
    </div>
  );
}

function OrderCard({ o }: { o: Tracked }) {
  const charges = Number(o.charges_inr) || 0;
  const delivery = Number(o.delivery_fee) || 0;
  const grand = Number(o.total_inr) + charges + delivery;
  const cancelled = o.status === "cancelled";

  return (
    <article
      className={`premium-card p-5 ${cancelled ? "opacity-70" : ""} ${
        o.status !== "delivered" && !cancelled ? "border-gold/30" : ""
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <p className="font-mono text-xs font-bold tracking-wider text-sand/85">
            #{o.id.slice(0, 8).toUpperCase()}
          </p>
          {o.token_no !== null && (
            <span className="rounded bg-gold/15 px-1.5 py-0.5 text-[10px] font-black text-gold">
              #{o.token_no}
            </span>
          )}
        </div>
        <p className="text-xs text-sand/90">
          {new Date(o.created_at).toLocaleString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
          })}
        </p>
      </div>

      {cancelled ? (
        <p className="mt-3 flex items-center gap-2 rounded-xl border border-chili/40 bg-chili/10 px-3 py-2 text-xs font-bold text-chili">
          <Ban className="h-3.5 w-3.5" />
          Order cancelled{o.cancel_reason ? ` â€” ${o.cancel_reason}` : ""}
        </p>
      ) : (
        <div className="mt-4">
          <Stepper status={o.status} orderType={o.order_type ?? "delivery"} />
          {o.status === "preparing" && (
            <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-gold">
              <ChefHat className="h-4 w-4" /> Your food is on the flame right now
            </p>
          )}
          {o.status === "out_for_delivery" && (
            <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-gold">
              ðŸ›µ Out the door â€” rider on the way to you
            </p>
          )}
          {o.status === "delivered" && (
            <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-leaf">
              <CheckCircle2 className="h-4 w-4" /> Enjoyed! Order again anytime
            </p>
          )}
        </div>
      )}

      {o.items?.length > 0 && (
        <ul className="mt-4 space-y-1 border-t border-cream/10 pt-3 text-sm">
          {o.items.map((it, i) => (
            <li key={i} className="flex justify-between gap-3">
              <span className="text-sand/90">
                <span className="font-bold text-cream">{it.qty}Ã—</span> {it.name}
              </span>
              <span className="whitespace-nowrap font-semibold">
                {formatINR(it.qty * it.price)}
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-cream/10 pt-4">
        <p className="text-xs text-sand/85">
          {o.order_type === "dine_in"
            ? `Dine-in${o.table_label ? ` Â· Table ${o.table_label}` : ""}`
            : o.order_type === "pickup"
              ? "Pickup at counter"
              : typeof o.distance_km === "number" && o.distance_km !== null
                ? `Delivery Â· ~${o.distance_km} km`
                : "Delivery"}
          {" Â· "}
          {o.payment_method === "upi"
            ? `UPI${o.payment_status === "paid" ? " paid" : ""}`
            : "Cash"}
        </p>
        <p className="font-display text-lg font-black text-gold">
          {formatINR(grand)}
        </p>
      </div>
    </article>
  );
}
