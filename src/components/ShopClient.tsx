"use client";

import { useEffect, useMemo, useState } from "react";
import { Leaf, Search, Star, X } from "lucide-react";
import DishCard from "./DishCard";
import type { Category, MenuItem } from "@/lib/dishes";

export default function ShopClient({
  cats,
  items,
  initialCat,
  initialVeg,
  initialBest,
  initialMax,
}: {
  cats: Category[];
  items: MenuItem[];
  initialCat: string;
  initialVeg: boolean;
  initialBest: boolean;
  initialMax: number | null;
}) {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState(initialCat);
  const [vegOnly, setVegOnly] = useState(initialVeg);
  const [bestOnly, setBestOnly] = useState(initialBest);
  const [maxPrice, setMaxPrice] = useState<number | null>(initialMax);
  const [availableOnly, setAvailableOnly] = useState(false);

  // Google's sitelinks searchbox sends users to /shop?q=<their words> —
  // seed the search box from that param once on mount.
  const [qSeeded, setQSeeded] = useState(false);
  useEffect(() => {
    if (qSeeded) return;
    setQSeeded(true);
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setQuery(q);
  }, [qSeeded]);

  // The price ceiling follows the live menu instead of a hardcoded number.
  const priceCap = useMemo(() => {
    const prices = items.map((i) => i.price_inr).filter((p) => p > 0);
    if (!prices.length) return 200;
    const rounded = Math.ceil(Math.max(...prices) / 50) * 50;
    return Math.max(100, rounded);
  }, [items]);

  const notAvailableCount = useMemo(
    () => items.filter((i) => i.is_available === false).length,
    [items]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      if (cat !== "all" && it.categories?.slug !== cat) return false;
      if (vegOnly && !it.is_veg) return false;
      if (bestOnly && !it.is_bestseller) return false;
      if (availableOnly && it.is_available === false) return false;
      if (maxPrice !== null && it.price_inr > maxPrice) return false;
      if (q && !`${it.name} ${it.description}`.includes(q)) return false;
      return true;
    });
  }, [items, cat, vegOnly, bestOnly, maxPrice, query, availableOnly]);

  function clearFilters() {
    setCat("all");
    setVegOnly(false);
    setBestOnly(false);
    setMaxPrice(null);
    setAvailableOnly(false);
    setQuery("");
  }

  const filtersActive =
    bestOnly ||
    maxPrice !== null ||
    vegOnly ||
    availableOnly ||
    cat !== "all" ||
    !!query;

  return (
    <div>
      {/* search + filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="flex flex-1 items-center gap-2.5 rounded-full border border-cream/15 bg-card px-5 py-3 focus-within:border-gold/60">
          <Search className="h-4 w-4 shrink-0 text-sand/90" />
          <span className="sr-only">Search the menu</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search bowls, sandwiches, pasta, maggie…"
            className="w-full bg-transparent text-sm outline-none placeholder:text-sand/65"
            maxLength={60}
            type="search"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setVegOnly((v) => !v)}
            aria-pressed={vegOnly}
            className={`flex items-center gap-2 rounded-full border px-4 py-3 text-sm font-bold transition ${
              vegOnly
                ? "border-leaf bg-leaf/20 text-cream"
                : "border-cream/15 bg-card text-sand/90 hover:border-leaf/60"
            }`}
          >
            <Leaf className="h-4 w-4" /> Veg
          </button>
          <button
            onClick={() => setBestOnly((v) => !v)}
            aria-pressed={bestOnly}
            className={`flex items-center gap-2 rounded-full border px-4 py-3 text-sm font-bold transition ${
              bestOnly
                ? "border-gold bg-gold/15 text-gold"
                : "border-cream/15 bg-card text-sand/90 hover:border-gold/50"
            }`}
          >
            <Star className="h-4 w-4" /> Specials
          </button>
          <button
            onClick={() => setMaxPrice((m) => (m === null ? priceCap : null))}
            aria-pressed={maxPrice !== null}
            className={`rounded-full border px-4 py-3 text-sm font-bold transition ${
              maxPrice !== null
                ? "border-gold bg-gold/15 text-gold"
                : "border-cream/15 bg-card text-sand/90 hover:border-gold/50"
            }`}
          >
            Under ₹{priceCap}
          </button>
          {notAvailableCount > 0 && (
            <button
              onClick={() => setAvailableOnly((v) => !v)}
              aria-pressed={availableOnly}
              className={`rounded-full border px-4 py-3 text-sm font-bold transition ${
                availableOnly
                  ? "border-chili bg-chili/15 text-chili"
                  : "border-cream/15 bg-card text-sand/90 hover:border-chili/50"
              }`}
            >
              Available only ({notAvailableCount} off)
            </button>
          )}
        </div>
      </div>

      {/* categories */}
      <div className="nice-scroll mt-4 flex gap-2 overflow-x-auto pb-1">
        {[{ slug: "all", name: "Everything" }, ...cats].map((c) => {
          const active = cat === c.slug;
          return (
            <button
              key={c.slug}
              onClick={() => setCat(c.slug)}
              aria-pressed={active}
              className={`whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                active
                  ? "bg-gold text-[#221809] shadow-lg shadow-gold/25"
                  : "border border-cream/15 bg-card text-sand/90 hover:border-gold/50 hover:text-cream"
              }`}
            >
              {c.name}
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-sand/90">
        <p aria-live="polite">
          Showing{" "}
          <span className="font-bold text-cream">{filtered.length}</span> of{" "}
          {items.length} dishes
        </p>
        {filtersActive && (
          <button
            onClick={clearFilters}
            className="flex items-center gap-1 rounded-full border border-cream/15 px-3 py-1 text-xs font-bold text-sand/90 transition hover:border-chili/60 hover:text-chili"
          >
            <X className="h-3 w-3" /> Clear filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-cream/15 p-12 text-center">
          <p className="font-display text-2xl">Nothing matched that craving</p>
          <p className="mt-2 text-sm text-sand/85">
            Try clearing the search or picking another category.
          </p>
        </div>
      ) : (
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item, i) => (
            <DishCard key={item.id} item={item} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
