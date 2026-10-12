"use client";

import { Clock, Minus, Plus, Star } from "lucide-react";
import { useCart } from "@/lib/cart";
import { formatINR, type MenuItem } from "@/lib/dishes";

export function VegMark({ veg }: { veg: boolean }) {
  return (
    <span
      className={`grid h-5 w-5 place-items-center rounded border-2 bg-night/80 ${
        veg ? "border-leaf" : "border-chili"
      }`}
      title={veg ? "Veg" : "Non-veg"}
    >
      <span
        className={`h-2 w-2 rounded-full ${veg ? "bg-leaf" : "bg-chili"}`}
      />
    </span>
  );
}

export default function DishCard({ item }: { item: MenuItem }) {
  const { lines, add, setQty } = useCart();
  const line = lines.find((l) => l.id === item.id);

  return (
    <article className="group overflow-hidden rounded-2xl border border-white/10 bg-card transition duration-300 hover:-translate-y-1 hover:border-gold/40 hover:shadow-2xl hover:shadow-gold/10">
      <div className="dish-art flex h-36 items-end justify-between p-3">
        <div className="relative z-10 flex gap-2">
          <VegMark veg={item.is_veg} />
          {item.is_bestseller && (
            <span className="flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[11px] font-bold text-night">
              <Star className="h-3 w-3 fill-night" /> Bestseller
            </span>
          )}
        </div>
        <span className="font-display relative z-10 text-4xl font-black text-cream/25 transition group-hover:text-cream/40">
          {item.name.charAt(0)}
        </span>
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-lg font-semibold leading-snug">
            {item.name}
          </h3>
          <p className="whitespace-nowrap text-lg font-bold text-gold">
            {formatINR(item.price_inr)}
          </p>
        </div>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-sand/65">
          {item.description}
        </p>
        <div className="mt-3 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs text-sand/55">
            <Clock className="h-3.5 w-3.5" /> {item.prep_time_mins} mins
            {item.categories ? ` · ${item.categories.name}` : ""}
          </span>
          {!line ? (
            <button
              onClick={() => add(item.id)}
              className="rounded-full border border-gold/50 px-4 py-1.5 text-sm font-bold text-gold transition hover:bg-gold hover:text-night"
            >
              Add +
            </button>
          ) : (
            <div className="flex items-center gap-1 rounded-full bg-gold p-1 text-night">
              <button
                onClick={() => setQty(item.id, line.qty - 1)}
                className="grid h-6 w-6 place-items-center rounded-full transition hover:bg-night/15"
                aria-label="Decrease"
              >
                <Minus className="h-3.5 w-3.5" strokeWidth={3} />
              </button>
              <span className="min-w-6 text-center text-sm font-bold">
                {line.qty}
              </span>
              <button
                onClick={() => setQty(item.id, line.qty + 1)}
                className="grid h-6 w-6 place-items-center rounded-full transition hover:bg-night/15"
                aria-label="Increase"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={3} />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
