"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Leaf, Search, Sparkles, Star, X } from "lucide-react";
import DishCard from "./DishCard";
import type { Category, MenuItem } from "@/lib/dishes";
import { popularPicks, searchMenu } from "@/lib/search";

type Suggestion = {
  key: string;
  kind: "dish" | "term";
  label: string;
  hint: string;
  apply: () => void;
};

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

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
  const [suggestOpen, setSuggestOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  // Google's sitelinks searchbox sends users to /shop?q=<their words> —
  // seed the search box from that param once on mount.
  const [qSeeded, setQSeeded] = useState(false);
  useEffect(() => {
    if (qSeeded) return;
    setQSeeded(true);
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setQuery(q);
  }, [qSeeded]);

  // Close the suggestion list when tapping anywhere else.
  useEffect(() => {
    function onDown(e: PointerEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setSuggestOpen(false);
      }
    }
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  // Typing a search means "search everything" — drop the category chip so a
  // craving for pasta doesn't hide behind a Bowls filter. Veg / price chips
  // stay on because those are real preferences.
  function changeQuery(next: string) {
    setQuery(next);
    setSuggestOpen(true);
    if (next.trim() && cat !== "all") setCat("all");
  }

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

  // Chips only — the query is handled by the search engine below so it can
  // rank, fuzzy-match and suggest instead of doing a plain substring check.
  const basePool = useMemo(() => {
    return items.filter((it) => {
      if (cat !== "all" && it.categories?.slug !== cat) return false;
      if (vegOnly && !it.is_veg) return false;
      if (bestOnly && !it.is_bestseller) return false;
      if (availableOnly && it.is_available === false) return false;
      if (maxPrice !== null && it.price_inr > maxPrice) return false;
      return true;
    });
  }, [items, cat, vegOnly, bestOnly, maxPrice, availableOnly]);

  const searching = query.trim().length > 0;
  const res = useMemo(() => searchMenu(basePool, query), [basePool, query]);
  // Used to tell "we don't serve that" apart from "your Veg/price filters hide it".
  const globalRes = useMemo(() => searchMenu(items, query), [items, query]);

  const shown = searching ? res.shown : basePool;
  const blockedByFilters =
    searching && !res.hasDirect && res.shown.length === 0 && globalRes.shown.length > 0;
  const totallyLost =
    searching && !res.hasDirect && res.shown.length === 0 && globalRes.shown.length === 0;

  const fallbackPicks = useMemo(
    () => popularPicks(basePool.length ? basePool : items, 6),
    [basePool, items]
  );

  // Autocomplete: dish names + a "did you mean / closest match" row. Built
  // from the full menu so suggestions keep working even when a chip is on.
  const suggestions: Suggestion[] = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    const out: Suggestion[] = [];
    const full = searchMenu(items, q);
    if (!full.hasDirect) {
      if (full.correction && full.correction !== q.toLowerCase()) {
        const fix = full.correction;
        out.push({
          key: "fix",
          kind: "term",
          label: `Search “${fix}”`,
          hint: "Did you mean?",
          apply: () => setQuery(fix),
        });
      } else if (full.intent) {
        const label = full.intent.label;
        out.push({
          key: "intent",
          kind: "term",
          label: `Show ${label} dishes`,
          hint: "Closest match",
          apply: () => setQuery(label),
        });
      }
    }
    const seen = new Set<string>();
    for (const d of full.shown) {
      if (seen.has(d.id)) continue;
      seen.add(d.id);
      out.push({
        key: d.id,
        kind: "dish",
        label: d.name,
        hint: `₹${d.price_inr}`,
        apply: () => {
          setQuery(d.name);
          setCat("all");
        },
      });
      if (out.length >= 6) break;
    }
    return out;
  }, [items, query]);

  function pickSuggestion(s: Suggestion) {
    s.apply();
    setSuggestOpen(false);
  }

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

  const showSuggestions = suggestOpen && suggestions.length > 0;

  return (
    <div>
      {/* search + filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div ref={boxRef} className="relative flex-1">
          <label className="flex w-full items-center gap-2.5 rounded-full border border-cream/15 bg-card px-5 py-3 focus-within:border-gold/60">
            <Search className="h-4 w-4 shrink-0 text-sand/90" />
            <span className="sr-only">Search the menu</span>
            <input
              value={query}
              onChange={(e) => changeQuery(e.target.value)}
              onFocus={() => setSuggestOpen(true)}
              onKeyDown={(e) => {
                if (e.key === "Escape" || e.key === "Enter") setSuggestOpen(false);
              }}
              placeholder="Search bowls, sandwiches, pasta, maggie…"
              className="w-full bg-transparent text-sm outline-none placeholder:text-sand/65"
              maxLength={60}
              type="search"
              aria-label="Search the menu"
              autoComplete="off"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSuggestOpen(false);
                }}
                aria-label="Clear search"
                className="shrink-0 rounded-full p-1 text-sand/80 transition hover:bg-cream/10 hover:text-cream"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </label>

          {showSuggestions && (
            <ul
              id="menu-suggestions"
              className="absolute inset-x-0 top-[calc(100%+8px)] z-30 overflow-hidden rounded-2xl border border-cream/15 bg-card shadow-2xl shadow-cream/20"
            >
              {suggestions.map((s) => (
                <li key={s.key}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => pickSuggestion(s)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm transition hover:bg-gold/10"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      {s.kind === "dish" ? (
                        <Search className="h-3.5 w-3.5 shrink-0 text-sand/70" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5 shrink-0 text-gold" />
                      )}
                      <span className="truncate font-medium text-cream">{s.label}</span>
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-sand/75">
                      {s.hint}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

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
          {searching && !res.hasDirect ? (
            shown.length > 0 ? (
              <>
                No exact match — showing{" "}
                <span className="font-bold text-cream">{shown.length}</span> similar{" "}
                {shown.length === 1 ? "dish" : "dishes"}
              </>
            ) : (
              <>No exact match for “{query.trim()}”</>
            )
          ) : (
            <>
              Showing <span className="font-bold text-cream">{shown.length}</span> of{" "}
              {items.length} dishes
            </>
          )}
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

      {/* "you searched something we don't have" explanations */}
      {searching && !res.hasDirect && res.shown.length > 0 && (
        <div className="mt-4 rounded-2xl border border-gold/30 bg-gold/[0.06] p-4">
          <p className="text-sm text-sand">
            No exact match for{" "}
            <span className="font-bold text-cream">“{query.trim()}”</span>
            {res.intent ? (
              <>
                {" "}
                — showing our closest{" "}
                <span className="font-semibold text-gold">
                  {cap(res.intent.label)}
                </span>{" "}
                dishes instead.
              </>
            ) : (
              <> — showing the closest dishes we serve instead.</>
            )}
          </p>
          {res.correction && res.correction !== query.trim().toLowerCase() && (
            <button
              onClick={() => setQuery(res.correction!)}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-card px-3.5 py-1.5 text-xs font-bold text-golddeep transition hover:border-gold hover:bg-gold/10"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Did you mean “{res.correction}”?
            </button>
          )}
        </div>
      )}

      {blockedByFilters && (
        <div className="mt-6 rounded-2xl border border-gold/30 bg-gold/[0.06] p-5">
          <p className="text-sm text-sand">
            <span className="font-bold text-cream">
              {globalRes.shown.length} dish{globalRes.shown.length === 1 ? "" : "es"}
            </span>{" "}
            match “{query.trim()}”, but your current filters hide{" "}
            {globalRes.shown.length === 1 ? "it" : "them"}.
          </p>
          <button
            onClick={clearFilters}
            className="mt-3 rounded-full bg-gold px-4 py-2 text-xs font-bold text-[#221809] transition hover:bg-golddeep hover:text-night"
          >
            Clear filters & show matches
          </button>
        </div>
      )}

      {totallyLost && (
        <div className="mt-6 rounded-3xl border border-dashed border-cream/20 bg-card/60 p-8 text-center">
          <Sparkles className="mx-auto h-6 w-6 text-gold" />
          <p className="mt-3 font-display text-2xl">
            We don’t have “{query.trim()}” (yet)
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-sand/85">
            No worries — here’s what everyone’s ordering right now. Or jump
            straight to a category.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {cats.map((c) => (
              <button
                key={c.slug}
                onClick={() => {
                  setQuery("");
                  setCat(c.slug);
                }}
                className="rounded-full border border-cream/15 bg-card px-4 py-2 text-sm font-semibold text-sand/90 transition hover:border-gold/50 hover:text-cream"
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {totallyLost || blockedByFilters ? (
        <>
          <p className="mt-7 font-display text-xl">
            {totallyLost ? "Popular right now" : "Popular with your filters"}
          </p>
          <div className="mt-3 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {fallbackPicks.map((item, i) => (
              <DishCard key={item.id} item={item} index={i} />
            ))}
          </div>
        </>
      ) : (
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((item, i) => (
            <DishCard key={item.id} item={item} index={i} />
          ))}
        </div>
      )}
    </div>
  );
}
