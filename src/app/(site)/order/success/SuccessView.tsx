import Link from "next/link";
import { ArrowRight, CheckCircle2, Phone, Radio } from "lucide-react";
import { formatINR } from "@/lib/dishes";

export default function SuccessView({
  id,
  total,
  subtotal,
  discount,
  coupon,
  delivery,
  hasDelivery,
  dist,
  phone,
}: {
  id: string;
  total: number;
  subtotal: number;
  discount: number;
  coupon: string;
  delivery: number;
  hasDelivery: boolean;
  dist: string | null;
  phone: string;
}) {
  const showTotal = total > 0;

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <CheckCircle2 className="mx-auto h-16 w-16 text-leaf" strokeWidth={1.5} />
      <h1 className="font-display mt-6 text-4xl font-black sm:text-5xl">
        Order confirmed!
      </h1>
      <p className="mt-4 text-sand/90">
        Dhonnobad! Your food hits the flame now
        {showTotal && (
          <>
            {" "}
            — <span className="font-bold text-gold">{formatINR(total)}</span>{" "}
            payable on delivery
          </>
        )}
        .
      </p>

      {id && (
        <p className="mx-auto mt-4 w-fit rounded-full border border-cream/15 bg-card px-4 py-2 font-mono text-xs text-sand/90">
          Order #{id.slice(0, 8).toUpperCase()}
        </p>
      )}

      {showTotal && (
        <dl className="mx-auto mt-5 w-fit space-y-1 rounded-2xl border border-cream/15 bg-card px-5 py-4 text-sm">
          {subtotal > 0 && (
            <div className="flex justify-between gap-8 text-sand/90">
              <dt>Subtotal</dt>
              <dd className="font-semibold text-cream">{formatINR(subtotal)}</dd>
            </div>
          )}
          {discount > 0 && (
            <div className="flex justify-between gap-8 text-leaf">
              <dt>Coupon{coupon ? ` ${coupon}` : ""}</dt>
              <dd className="font-semibold">−{formatINR(discount)}</dd>
            </div>
          )}
          {hasDelivery && (
            <div className="flex justify-between gap-8 text-sand/90">
              <dt>Delivery</dt>
              <dd className="font-semibold text-cream">
                {delivery === 0 ? "FREE" : formatINR(delivery)}
              </dd>
            </div>
          )}
          <div className="flex justify-between gap-8 border-t border-cream/10 pt-1 font-bold">
            <dt>Total</dt>
            <dd className="font-display text-lg text-gold">{formatINR(total)}</dd>
          </div>
          {dist && (
            <div className="flex justify-between gap-8 text-xs text-sand/90">
              <dt>Distance</dt>
              <dd>~{dist} km from the kitchen</dd>
            </div>
          )}
        </dl>
      )}

      <p className="mx-auto mt-4 flex w-fit items-center gap-2 rounded-full bg-gold/10 px-5 py-2.5 text-sm font-semibold text-gold">
        <Radio className="h-4 w-4" /> Watch it cook live — placed → preparing →
        on its way
      </p>

      <p className="mt-4 flex items-center justify-center gap-2 text-sm text-sand/85">
        <Phone className="h-4 w-4" /> Need to change something? Call us and we
        will update it before it leaves the kitchen.
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/orders"
          className="flex items-center gap-2 rounded-full bg-gold px-7 py-3 font-bold text-[#221809] transition hover:brightness-110"
        >
          Track your order <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
        </Link>
        <Link
          href="/shop"
          className="flex items-center gap-2 rounded-full border border-cream/20 px-7 py-3 font-semibold transition hover:border-gold/60 hover:text-gold"
        >
          Order more
        </Link>
      </div>
    </div>
  );
}
