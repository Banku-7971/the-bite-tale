"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Clock, Minus, Plus, Star } from "lucide-react";
import { useCart } from "@/lib/cart";
import { formatINR, type MenuItem } from "@/lib/dishes";

export function VegMark({ veg }: { veg: boolean }) {
  return (
    <span
      className={`grid h-5 w-5 place-items-center rounded border-2 bg-black/60 ${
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

export default function DishCard({ item, index }: { item: MenuItem; index?: number }) {
  const { lines, add, setQty } = useCart();
  const line = lines.find((l) => l.id === item.id);
  const [justAdded, setJustAdded] = useState(false);
  const popTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (popTimer.current) clearTimeout(popTimer.current); }, []);

  // A dish the kitchen has switched off stays on the menu — it is just
  // marked "Not available" and cannot be ordered.
  const available = item.is_available !== false;

  function addToCart() {
    if (!available) return;
    add(item.id);
    setJustAdded(true);
    if (popTimer.current) clearTimeout(popTimer.current);
    popTimer.current = setTimeout(() => setJustAdded(false), 1100);
  }

  return (
    <article
      className={`premium-card group overflow-hidden transition duration-300 ${
        available
          ? "hover:-translate-y-1.5 hover:border-gold/60 hover:shadow-[0_28px_60px_-24px_rgba(184,122,8,0.45)]"
          : "opacity-70"
      }`}
    >
      <Link
        href={`/dish/${item.slug}`}
        className={`dish-art m-2 flex h-36 items-end justify-between rounded-2xl p-3 ring-1 ring-[#2b2118]/10 ${
          available ? "" : "grayscale"
        }`}
        aria-label={`View ${item.name}`}
      >
        {item.image_url && (
          <Image
            src={item.image_url}
            alt={item.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition duration-500 group-hover:scale-105"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-night/70 via-transparent to-transparent" />
        <div className="relative z-10 flex gap-2">
          <VegMark veg={item.is_veg} />
          {item.is_bestseller && (
            <span className="flex items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[11px] font-bold text-[#221809]">
              <Star className="h-3 w-3 fill-[#221809]" /> Bestseller
            </span>
          )}
          {!available && (
            <span className="flex items-center gap-1 rounded-full bg-cream px-2.5 py-1 text-[11px] font-bold text-[#faf3e6]">
              Not available
            </span>
          )}
        </div>
        <span className="font-display relative z-10 text-4xl font-black text-[#faf3e6]/25 transition group-hover:text-[#faf3e6]/40">
          {item.name.charAt(0)}
        </span>
      </Link>

      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/dish/${item.slug}`} className="transition hover:text-gold">
            <h3 className="font-display text-lg font-semibold leading-snug">
              {item.name}
            </h3>
          </Link>
          <p className="font-display whitespace-nowrap text-xl font-black text-[#221809] underline decoration-gold decoration-2 underline-offset-[6px]">
            {formatINR(item.price_inr)}
          </p>
        </div>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-sand/65">
          {item.description}
        </p>
        {(item.tags ?? []).length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {(item.tags ?? []).slice(0, 3).map((t) => (
              <span key={t} className="rounded-full bg-cream/10 px-2.5 py-0.5 text-[11px] font-semibold text-sand/75">
                {t}
              </span>
            ))}
          </div>
        )}
        <div className="mt-3 flex items-center justify-between gap-2">
          <Link
            href={`/dish/${item.slug}`}
            className="flex min-w-0 items-center gap-2 text-xs font-bold text-sand/55 transition hover:text-gold"
          >
            <span className="shrink-0 text-[11px] font-black uppercase tracking-[0.2em] text-gold/80">
              {typeof index === "number" ? `N°${String(index + 1).padStart(2, "0")}` : "TBT"}
            </span>
            <span className="flex items-center gap-1 truncate">
              <Clock className="h-3.5 w-3.5 shrink-0" /> {item.prep_time_mins} mins · full story
              <ArrowRight className="h-3 w-3 shrink-0" />
            </span>
          </Link>
          {!available ? (
            <span className="shrink-0 rounded-full bg-cream/10 px-4 py-1.5 text-sm font-bold text-sand/60">
              Sold out
            </span>
          ) : !line ? (
            <button
              onClick={addToCart}
              aria-label={`Add ${item.name} to your thali`}
              className={`rounded-full px-4 py-1.5 text-sm font-bold transition ${
                justAdded
                  ? "scale-105 bg-leaf text-white shadow-md shadow-leaf/30"
                  : "border border-gold/50 text-gold hover:bg-gold hover:text-[#221809]"
              }`}
            >
              {justAdded ? (
                <span className="flex items-center gap-1">
                  <Check className="h-3.5 w-3.5" strokeWidth={3} /> Added
                </span>
              ) : (
                "Add +"
              )}
            </button>
          ) : (
            <div className="flex items-center gap-1 rounded-full bg-gold p-1 text-[#221809]">
              <button
                onClick={() => setQty(item.id, line.qty - 1)}
                className="grid h-6 w-6 place-items-center rounded-full transition hover:bg-night/15"
                aria-label={`One fewer ${item.name}`}
              >
                <Minus className="h-3.5 w-3.5" strokeWidth={3} />
              </button>
              <span className="min-w-6 text-center text-sm font-bold">
                {line.qty}
              </span>
              <button
                onClick={() => setQty(item.id, line.qty + 1)}
                className="grid h-6 w-6 place-items-center rounded-full transition hover:bg-night/15"
                aria-label={`One more ${item.name}`}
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
