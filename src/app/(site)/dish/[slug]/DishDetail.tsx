"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Maximize2, Minus, Plus, ShoppingBag, Star, X } from "lucide-react";
import { useCart } from "@/lib/cart";
import { formatINR, unitPrice, type MenuItem } from "@/lib/dishes";
import { dishPhoto } from "@/lib/dish-art";
import { VegMark } from "@/components/DishCard";
import type { RatingSummary } from "@/lib/reviews";

export function Stars({ value, className = "h-4 w-4" }: { value: number; className?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`${className} ${i <= Math.round(value) ? "fill-gold text-gold" : "text-sand/85"}`}
        />
      ))}
    </span>
  );
}

export default function DishDetail({
  dish,
  summary,
}: {
  dish: MenuItem;
  summary: RatingSummary;
}) {
  const { add, openCart } = useCart();
  const [qty, setQty] = useState(1);
  const [chosen, setChosen] = useState<string[]>([]);
  const [zoom, setZoom] = useState(false);
  const addOns = dish.add_ons ?? [];
  const hasAddOns = addOns.length > 0;
  const lineTotal = unitPrice(dish, chosen) * qty;
  const available = dish.is_available !== false;
  const photo = dishPhoto(dish);

  function toggleAddOn(id: string) {
    setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  }

  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoom(false);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [zoom]);

  const badges = (
    <span className="absolute bottom-4 left-4 z-10 flex flex-wrap gap-2">
      <VegMark veg={dish.is_veg} />
      {dish.is_bestseller && (
        <span className="flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[11px] font-bold text-[#221809]">
          <Star className="h-3 w-3 fill-[#221809]" /> Bestseller
        </span>
      )}
      {!available && (
        <span className="flex items-center gap-1 rounded-full bg-cream px-2.5 py-1 text-[11px] font-bold text-[#faf3e6]">
          Not available
        </span>
      )}
    </span>
  );

  return (
    <div className="mt-6 grid gap-8 lg:grid-cols-2">
      <div
        className={`dish-art relative overflow-hidden rounded-3xl shadow-[0_30px_70px_-30px_rgba(122,90,40,0.55)] ring-1 ring-[#2b2118]/10 ${
          available ? "" : "grayscale"
        }`}
      >
        {photo ? (
          <button
            type="button"
            onClick={() => setZoom(true)}
            className="group relative block w-full cursor-zoom-in text-left"
            aria-label={`Open the ${dish.name} photo full screen`}
          >
            {/* Intrinsic ratio + object-contain: the uploaded photo is never cropped. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo}
              alt={dish.name}
              className="mx-auto block h-auto max-h-[72vh] w-auto max-w-full object-contain"
              loading="eager"
            />
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night/80 via-transparent to-transparent" />
            <span className="absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded-full bg-night/75 px-3 py-1.5 text-[11px] font-bold text-cream backdrop-blur transition group-hover:bg-night/95">
              <Maximize2 className="h-3.5 w-3.5" /> Tap to enlarge
            </span>
            {badges}
          </button>
        ) : (
          <div className="relative grid min-h-72 place-items-center lg:min-h-96">
            <span className="font-display text-[10rem] font-black text-[#faf3e6]/15">
              {dish.name.charAt(0)}
            </span>
            {badges}
          </div>
        )}
      </div>

      <div>
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold">
          {dish.categories?.name ?? "From the kitchen"}
        </p>
        <h1 className="font-display mt-2 text-4xl font-black sm:text-5xl">
          {dish.name}
        </h1>
        <a href="#reviews" className="mt-3 inline-flex items-center gap-2 text-sm text-sand/90 transition hover:text-gold">
          <Stars value={summary.avg} />
          {summary.count > 0 ? (
            <span>
              <span className="font-bold text-cream">{summary.avg.toFixed(1)}</span> ·{" "}
              {summary.count} review{summary.count === 1 ? "" : "s"}
            </span>
          ) : (
            <span>No reviews yet — be the first</span>
          )}
        </a>
        <p className="mt-4 leading-relaxed text-sand/90">{dish.description}</p>

        {(dish.tags ?? []).length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {(dish.tags ?? []).map((t) => (
              <span key={t} className="rounded-full bg-cream/10 px-3 py-1 text-xs font-semibold text-sand/90">
                {t}
              </span>
            ))}
          </div>
        )}

        {hasAddOns && (
          <div className="mt-6">
            <p className="text-[11px] font-black uppercase tracking-[0.18em] text-gold/90">
              Make it heartier
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {addOns.map((a) => {
                const on = chosen.includes(a.id);
                return (
                  <button
                    key={a.id}
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => toggleAddOn(a.id)}
                    className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left transition ${
                      on
                        ? "border-gold bg-gold/10"
                        : "border-cream/15 bg-night/40 hover:border-gold/40"
                    }`}
                  >
                    <span
                      className={`grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 transition ${
                        on ? "border-gold bg-gold" : "border-cream/30"
                      }`}
                      aria-hidden="true"
                    >
                      {on && <Check className="h-3.5 w-3.5 text-[#221809]" strokeWidth={3.5} />}
                    </span>
                    <span className="flex-1 text-sm font-bold">{a.name}</span>
                    <span
                      className={`font-display text-sm font-black ${on ? "text-gold" : "text-sand/85"}`}
                    >
                      +{formatINR(a.price)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-5 flex items-center gap-4">
          <p className="font-display text-4xl font-black text-gold">
            {formatINR(dish.price_inr)}
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {available ? (
            <>
              <div className="flex items-center gap-1 rounded-full border border-cream/15 p-1.5">
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="grid h-9 w-9 place-items-center rounded-full transition hover:bg-cream/10"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" strokeWidth={3} />
                </button>
                <span className="min-w-8 text-center text-lg font-bold">{qty}</span>
                <button
                  onClick={() => setQty((q) => Math.min(20, q + 1))}
                  className="grid h-9 w-9 place-items-center rounded-full transition hover:bg-cream/10"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" strokeWidth={3} />
                </button>
              </div>
              <button
                onClick={() => {
                  add(dish.id, qty, chosen);
                  openCart();
                }}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-gold py-3.5 font-bold text-[#221809] shadow-xl shadow-gold/25 transition hover:brightness-110 sm:flex-none sm:px-8"
              >
                <ShoppingBag className="h-4 w-4" strokeWidth={2.5} />
                Add · {formatINR(lineTotal)}
              </button>
            </>
          ) : (
            <div className="w-full rounded-2xl border border-chili/40 bg-chili/10 px-5 py-4">
              <p className="font-display text-lg font-bold text-chili">
                Not available right now
              </p>
              <p className="mt-1 text-sm text-sand/90">
                We have run out of this one for today. It is still on the menu —
                check back later or browse the rest of the spread.
              </p>
              <Link
                href="/shop"
                className="mt-3 inline-flex items-center gap-2 rounded-full border border-cream/20 px-5 py-2.5 text-sm font-bold transition hover:border-gold/60 hover:text-gold"
              >
                Browse the menu
              </Link>
            </div>
          )}
        </div>
        <p className="mt-3 text-xs text-sand/90">
          Cooked fresh after you order · Free delivery over ₹499
        </p>
      </div>

      {zoom && photo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${dish.name} photo`}
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/92 p-4 backdrop-blur-sm"
          onClick={() => setZoom(false)}
        >
          <button
            type="button"
            onClick={() => setZoom(false)}
            aria-label="Close photo"
            className="absolute right-4 top-4 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-cream transition hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo}
            alt={dish.name}
            className="max-h-[90vh] max-w-[95vw] rounded-2xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          <p className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-night/80 px-4 py-1.5 text-xs font-bold text-cream">
            {dish.name}
          </p>
        </div>
      )}
    </div>
  );
}
