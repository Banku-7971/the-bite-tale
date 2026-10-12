"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Leaf, Search } from "lucide-react";
import DishCard from "./DishCard";
import type { Category, MenuItem } from "@/lib/dishes";

export default function ShopClient({
  cats,
  items,
}: {
  cats: Category[];
  items: MenuItem[];
}) {
  const params = useSearchParams();
  const valid = useMemo(() => new Set(cats.map((c) => c.slug)), [cats]);
  const requested = params.get("cat") ?? "all";

  const [query, setQuery] = useState("");
  const [cat, setCat] = useState(valid.has(requested) ? requested : "all");
  const [vegOnly, setVegOnly] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      if (cat !== "all" && it.categories?.slug !== cat) return false;
      if (vegOnly && !it.is_veg) return false;
      if (q && !`${it.name} ${it.description}`.toLowerCase().includes(q))
        return false;
      return true;
    });
  }, [items, cat, vegOnly, query]);

  return (
    <div>
      {/* search + veg */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="flex flex-1 items-center gap-2.5 rounded-full border border-white/15 bg-card px-5 py-3 focus-within:border-gold/60">
          <Search className="h-4 w-4 shrink-0 text-sand/50" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search biryani, rolls, chilli chicken…"
            className="w-full bg-transparent text-sm outline-none placeholder:text-sand/40"
            maxLength={60}
          />
        </label>
        <button
          onClick={() => setVegOnly((v) => !v)}
          className={`flex items-center gap-2 rounded-full border px-5 py-3 text-sm font-bold transition ${
            vegOnly
              ? "border-leaf bg-leaf/20 text-cream"
              : "border-white/15 bg-card text-sand/70 hover:border-leaf/60"
          }`}
        >
          <Leaf className="h-4 w-4" /> Veg only
        </button>
      </div>

      {/* categories */}
      <div className="nice-scroll mt-4 flex gap-2 overflow-x-auto pb-1">
        {[{ slug: "all", name: "Everything" }, ...cats].map((c) => (
          <button
            key={c.slug}
            onClick={() => setCat(c.slug)}
            className={`whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-semibold transition ${
              cat === c.slug
                ? "bg-gold text-night shadow-lg shadow-gold/25"
                : "border border-white/15 bg-card text-sand/70 hover:border-gold/50 hover:text-cream"
            }`}
          >
            {c.name}
          </button>
        ))}
      </div>

      <p className="mt-6 text-sm text-sand/55">
        Showing{" "}
        <span className="font-bold text-cream">{filtered.length}</span> of{" "}
        {items.length} dishes
      </p>

      {filtered.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-white/15 p-12 text-center">
          <p className="font-display text-2xl">Nothing matched that craving</p>
          <p className="mt-2 text-sm text-sand/60">
            Try clearing the search or picking another category.
          </p>
        </div>
      ) : (
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <DishCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
