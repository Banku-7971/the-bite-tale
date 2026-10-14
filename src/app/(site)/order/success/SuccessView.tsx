"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, Timer } from "lucide-react";

export default function SuccessView() {
  const sp = useSearchParams();
  const id = sp.get("id") ?? "";
  const total = Number(sp.get("total") ?? 0);
  const showTotal = Number.isFinite(total) && total > 0;
  const delivery = Number(sp.get("delivery") ?? NaN);
  const dist = sp.get("dist") ?? "";
  const showDelivery = Number.isFinite(delivery) && delivery >= 0;

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <CheckCircle2 className="mx-auto h-16 w-16 text-leaf" strokeWidth={1.5} />
      <h1 className="font-display mt-6 text-4xl font-black sm:text-5xl">
        Order confirmed!
      </h1>
      <p className="mt-4 text-sand/70">
        Dhonnobad! Your food hits the flame now
        {showTotal && (
          <>
            {" "}
            — <span className="font-bold text-gold">₹{total}</span> payable on
            delivery
          </>
        )}
        .
      </p>
      {id && (
        <p className="mx-auto mt-4 w-fit rounded-full border border-cream/15 bg-card px-4 py-2 font-mono text-xs text-sand/70">
          Order #{id.slice(0, 8).toUpperCase()}
        </p>
      )}
      {showDelivery && (
        <p className="mx-auto mt-3 w-fit rounded-full border border-cream/15 bg-card px-4 py-2 text-xs font-semibold text-sand/70">
          {delivery === 0 ? "FREE delivery" : `+ ₹${delivery} delivery`}
          {dist && ` · ~${dist} km away`}
        </p>
      )}
      <p className="mx-auto mt-4 flex w-fit items-center gap-2 rounded-full bg-gold/10 px-5 py-2.5 text-sm font-semibold text-gold">
        <Timer className="h-4 w-4" /> Usually about 35 minutes
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Link
          href="/shop"
          className="flex items-center gap-2 rounded-full bg-gold px-7 py-3 font-bold text-[#221809] transition hover:brightness-110"
        >
          Order more <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
        </Link>
        <Link
          href="/"
          className="rounded-full border border-cream/20 px-7 py-3 font-semibold transition hover:border-gold/60 hover:text-gold"
        >
          Home
        </Link>
      </div>
    </div>
  );
}
