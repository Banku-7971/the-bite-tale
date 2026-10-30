"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Bike, Minus, Plus, Shuffle, Trash2, X } from "lucide-react";
import { keyOf, useCart } from "@/lib/cart";
import {
  addOnNames,
  formatINR,
  unitPrice,
  validAddOnIds,
  type MenuItem,
} from "@/lib/dishes";
import type { FestivalState } from "@/lib/festivals";
import { useEffect, useRef, useState } from "react";
import { VegMark } from "./DishCard";

const CART_EMOJIS = ["ðŸ—", "ðŸ•", "ðŸ”", "ðŸŒ®", "ðŸœ", "ðŸ›", "ðŸ¥˜", "ðŸ°", "ðŸ©", "ðŸª", "ðŸ¥Ÿ", "ðŸš", "ðŸ²", "ðŸŸ", "ðŸŒ¯", "ðŸ§", "ðŸ¥ž", "ðŸ¥", "ðŸž", "ðŸ¦", "ðŸ§‹", "ðŸµ", "ðŸ¯", "ðŸ¤", "ðŸ¥ ", "ðŸ¢", "ðŸ¡", "ðŸ¨"];

// Tons of floating food emojis â€” positions derive from index + seed, starting
// at seed 0 so the server render and hydration match exactly. The seed ticks
// client-side to reshuffle the storm.
function CartEmojiField({ seed }: { seed: number }) {
  const dots = Array.from({ length: 26 }, (_, i) => ({
    i,
    emoji: CART_EMOJIS[(i + seed) % CART_EMOJIS.length],
    left: (i * 37 + 11 + seed * 29) % 100,
    top: (i * 53 + 7 + seed * 17) % 100,
    size: 13 + (((i + seed) * 7) % 19),
    delay: -(((i + seed) * 0.83) % 7),
    duration: 5 + ((i + seed) % 4) * 1.8,
    blur: (i + seed) % 4 === 0,
  }));
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {dots.map((d) => (
        <span
          key={d.i}
          className="cart-emoji"
          style={{
            left: `${d.left}%`,
            top: `${d.top}%`,
            fontSize: d.size,
            opacity: 0.35,
            filter: d.blur ? "blur(1.5px)" : undefined,
            animationDelay: `${d.delay}s`,
            animationDuration: `${d.duration}s`,
          }}
        >
          {d.emoji}
        </span>
      ))}
    </div>
  );
}

export default function CartDrawer({
  menu,
  festival,
  deliveryFee,
  freeDeliveryAt,
  acceptingOrders = true,
  closedNote = "",
}: {
  menu: MenuItem[];
  festival: FestivalState;
  deliveryFee: number;
  freeDeliveryAt: number;
  acceptingOrders?: boolean;
  closedNote?: string;
}) {
  // Real-time tracking: seeded from the server (always right, even on
  // first paint), then re-synced from the server â€” device clocks are never
  // trusted, so a wrong phone clock can't show the wrong daypart.
  const [epoch, setEpoch] = useState(festival.bucket);
  const [daypart, setDaypart] = useState(festival.daypart);
  useEffect(() => {
    let live = true;
    const sync = () => {
      fetch("/api/now", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (!live || !d) return;
          if (typeof d.bucket === "number") setEpoch(d.bucket);
          if (typeof d.daypart === "string") setDaypart(d.daypart);
        })
        .catch(() => {});
    };
    const t = setInterval(sync, 30000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, []);

  // Everything rotates together on the clock â€” headline, bubble, mascot,
  // quote, emoji storm. Same bucket = same face for everyone.
  const pool = festival.pool.length > 0 ? festival.pool : [festival.quote];
  const liveQuote = pool[epoch % pool.length];
  const seed = epoch;
  // Order-nudge headlines that know the time of day.
  const NUDGES: Record<string, string[]> = {
    Morning: [
      "Good morning! Breakfast sorted?",
      "Shokal shokal khide?",
      "Pujo morning = pet-pujo morning.",
    ],
    Noon: [
      "Dupurer khide? Thali incoming.",
      "Lunch o'clock â€” beat the rush.",
      "Bhaat-ghum later. Food first.",
    ],
    Afternoon: [
      "Bikeler adda needs snacks.",
      "4pm cravings are real.",
      "Cha + chop? Say less.",
    ],
    Evening: [
      "Shondhebelar adda? Bring food.",
      "Evening hunger hits different.",
      "Pandal-hop fuel first.",
    ],
    Night: [
      "Midnight cravings? Amra achhi.",
      "Late-night khide, solved.",
      "Rater adda, gorom khabar.",
    ],
  };
  const nudgePool = NUDGES[daypart];
  const headline = nudgePool[epoch % nudgePool.length];
  const subline = festival.dayName
    ? `${festival.dayName} Â· ${daypart}`
    : `${daypart} in Kolkata`;
  const bubbles = ["ekhono khali?", "khali cart?", "oi! khali!", "khali thali?", "khide payni?"];
  const mascots = ["ðŸ˜‹", "ðŸª”", "ðŸ¤¤", "ðŸŽ‰", "ðŸ˜", "ðŸ˜", "ðŸ¤©", "ðŸŒ¸", "ðŸ˜œ", "ðŸ½ï¸", "ðŸ¥³", "ðŸŽŠ"];
  const bubble = bubbles[(epoch + 1) % bubbles.length];
  const mascot = mascots[(epoch + 2) % mascots.length];
  const { lines, isOpen, closeCart, setQty, remove, add } = useCart();
  const closeRef = useRef<HTMLButtonElement>(null);

  // Escape closes the drawer and focus returns to the close button â€” a
  // keyboard user must never be trapped in the cart.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeCart();
      }
    };
    document.addEventListener("keydown", onKey);
    const t = setTimeout(() => closeRef.current?.focus(), 60);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      clearTimeout(t);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, closeCart]);

  const byId = new Map(menu.map((m) => [m.id, m]));
  // Each line resolves its add-ons against the live menu: IDs the kitchen
  // has meanwhile dropped fall off quietly, names/prices read from the dish.
  const detailed = lines
    .map((l) => {
      const item = byId.get(l.id);
      if (!item) return null;
      const kept = validAddOnIds(item, l.addons);
      return {
        key: keyOf(l),
        item,
        qty: l.qty,
        addons: kept,
        unit: unitPrice(item, kept),
      };
    })
    .filter((l): l is NonNullable<typeof l> => l !== null);
  // Count only dishes that still exist (stale saved IDs are ignored).
  const visibleCount = detailed.reduce((n, l) => n + l.qty, 0);
  // Anything the kitchen has switched off since it was added to the cart.
  const unavailable = detailed.filter((l) => l.item.is_available === false);
  const total = detailed.reduce(
    (n, l) => n + (l.item.is_available === false ? 0 : l.unit * l.qty),
    0
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            role="dialog"
            aria-modal="true"
            aria-label="Your thali"
            className="fixed right-0 top-0 z-[80] flex h-full w-full max-w-md flex-col border-l border-cream/10 bg-coal"
          >
            <div className="flex items-center justify-between border-b border-cream/10 bg-gradient-to-r from-gold/10 via-transparent to-chili/10 p-4">
              <div>
                <h2 className="font-display text-xl font-black">
                  Your Thali{" "}
                  <span className="rounded-full bg-gold px-2.5 py-0.5 align-middle text-sm text-[#221809]">
                    {visibleCount}
                  </span>
                </h2>
                <p className="mt-0.5 text-xs text-sand/90">
                  {visibleCount === 0 ? "ekhono khali â€” fix that below" : "pet pujo loadingâ€¦"}
                </p>
              </div>
              <button
                ref={closeRef}
                onClick={closeCart}
                className="grid h-9 w-9 place-items-center rounded-full bg-cream/5 transition hover:bg-cream/10"
                aria-label="Close cart"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="nice-scroll flex-1 overflow-y-auto p-4">
              {detailed.length === 0 ? (
                <div className="relative flex h-full flex-col items-center justify-center gap-2.5 overflow-y-auto px-6 py-6 text-center">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-24 h-72 w-72 -translate-x-1/2 rounded-full blur-[90px]"
                    style={{ background: "radial-gradient(circle, rgba(233,163,25,0.20), transparent 65%)" }}
                  />
                  {["âœ¦", "âœ§", "âœ¦"].map((s, i) => (
                    <span
                      key={i}
                      aria-hidden="true"
                      className="cart-sparkle absolute text-gold/70"
                      style={{
                        left: `${[12, 82, 70][i]}%`,
                        top: `${[18, 26, 62][i]}%`,
                        fontSize: [14, 11, 16][i],
                        animationDelay: `${i * 0.9}s`,
                      }}
                    >
                      {s}
                    </span>
                  ))}
                  <CartEmojiField seed={seed} />
                  <p className="speech-bubble bubble-bounce relative rounded-full bg-night px-4 py-1.5 text-sm font-bold text-gold shadow-xl">
                    {bubble}
                  </p>
                  <p aria-hidden="true" className="mascot-bounce relative mt-1 text-7xl leading-none drop-shadow-[0_10px_25px_rgba(233,163,25,0.35)]">
                    {mascot}
                  </p>
                  <p className="font-display mt-1 text-[1.7rem] font-black leading-tight">
                    {headline}
                    {subline && (
                      <>
                        <br />
                        <span className="text-lg font-bold text-gold">{subline}</span>
                      </>
                    )}
                  </p>
                  <p key={liveQuote} className="max-w-60 text-sm italic leading-relaxed text-gold/90">
                    â€œ{liveQuote}â€
                  </p>
                  <Link
                    href="/shop"
                    onClick={closeCart}
                    className="mt-1 flex items-center gap-2 rounded-full bg-gold px-7 py-3 text-sm font-black uppercase tracking-wider text-[#221809] shadow-xl shadow-gold/25 transition hover:scale-[1.03] hover:brightness-110 active:scale-95"
                  >
                    Order for adda <ArrowRight className="h-4 w-4" strokeWidth={3} />
                  </Link>
                  <button
                    onClick={() => {
                      const pool = menu.filter((m) => m.is_available);
                      if (pool.length === 0) return;
                      add(pool[Math.floor(Math.random() * pool.length)].id, 1);
                    }}
                    className="flex items-center gap-1.5 rounded-full border border-dashed border-gold/50 px-5 py-2 text-xs font-bold text-gold transition hover:bg-gold/10 active:scale-95"
                  >
                    <Shuffle className="h-3.5 w-3.5" /> Surprise me â€” pick for me
                  </button>
                  <div className="mt-3 flex w-full items-center gap-3 text-[11px] font-bold uppercase tracking-[0.2em] text-sand/85">
                    <span className="h-px flex-1 bg-cream/10" />
                    Or start with
                    <span className="h-px flex-1 bg-cream/10" />
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    <Link
                      href="/shop?best=1"
                      onClick={closeCart}
                      className="rounded-full border border-cream/15 px-4 py-2 text-xs font-bold text-sand/90 transition hover:border-gold/60 hover:text-gold"
                    >
                      House specials
                    </Link>
                    <Link
                      href="/shop?veg=1"
                      onClick={closeCart}
                      className="rounded-full border border-cream/15 px-4 py-2 text-xs font-bold text-sand/90 transition hover:border-gold/60 hover:text-gold"
                    >
                      Veg picks
                    </Link>
                    <Link
                      href="/shop?max=200"
                      onClick={closeCart}
                      className="rounded-full border border-cream/15 px-4 py-2 text-xs font-bold text-sand/90 transition hover:border-gold/60 hover:text-gold"
                    >
                      Under â‚¹200
                    </Link>
                  </div>
                  <p className="mt-1 text-[10px] font-bold uppercase leading-relaxed tracking-[0.14em] text-sand/85">
                    Delivering across Kolkata
                    <br />
                    Hot from Haritaki Bagan
                  </p>
                </div>
              ) : (
                <motion.ul layout className="space-y-3">
                  <AnimatePresence initial={false}>
                    {detailed.map((l) => (
                      <motion.li
                        key={l.key}
                        layout
                        initial={{ opacity: 0, x: 60, scale: 0.96 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, x: 80, scale: 0.94 }}
                        transition={{ type: "spring", damping: 26, stiffness: 320 }}
                        className="flex gap-3 premium-card p-3"
                      >
                        <Link
                          href={`/dish/${l.item.slug}`}
                          onClick={closeCart}
                          className="relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-coal"
                        >
                          {l.item.image_url ? (
                            <Image
                              src={l.item.image_url}
                              alt={l.item.name}
                              fill
                              sizes="64px"
                              className="object-cover"
                            />
                          ) : (
                            <span className="font-display text-2xl font-black text-gold/70">
                              {l.item.name.charAt(0)}
                            </span>
                          )}
                        </Link>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="flex items-center gap-1.5 text-sm font-bold leading-snug">
                              <VegMark veg={l.item.is_veg} />
                              <Link
                                href={`/dish/${l.item.slug}`}
                                onClick={closeCart}
                                className="truncate transition hover:text-gold"
                              >
                                {l.item.name}
                              </Link>
                            </p>
                            <button
                              onClick={() => remove(l.key)}
                              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-sand/85 transition hover:bg-chili/20 hover:text-chili"
                              aria-label={`Remove ${l.item.name} from your thali`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <div className="mt-2 flex items-center justify-between">
                            <div className="flex items-center gap-1 rounded-full bg-gold p-1 text-[#221809] shadow-md shadow-gold/20">
                              <button
                                onClick={() => setQty(l.key, l.qty - 1)}
                                className="grid h-6 w-6 place-items-center rounded-full transition hover:bg-night/15 active:scale-90"
                                aria-label={`One fewer ${l.item.name}`}
                              >
                                <Minus className="h-3.5 w-3.5" strokeWidth={3} />
                              </button>
                              <motion.span
                                key={l.qty}
                                initial={{ scale: 1.4 }}
                                animate={{ scale: 1 }}
                                className="min-w-6 text-center text-sm font-black"
                              >
                                {l.qty}
                              </motion.span>
                              <button
                                onClick={() => setQty(l.key, l.qty + 1)}
                                className="grid h-6 w-6 place-items-center rounded-full transition hover:bg-night/15 active:scale-90"
                                aria-label={`One more ${l.item.name}`}
                              >
                                <Plus className="h-3.5 w-3.5" strokeWidth={3} />
                              </button>
                            </div>
                            <p className="text-sm font-black">
                              {l.item.is_available === false ? (
                                <span className="text-sand/85 line-through">
                                  {formatINR(l.unit * l.qty)}
                                </span>
                              ) : (
                                formatINR(l.unit * l.qty)
                              )}
                            </p>
                          </div>
                          {l.addons.length > 0 && (
                            <p className="mt-1 text-[11px] font-semibold text-gold/85">
                              + {addOnNames(l.item, l.addons)}
                            </p>
                          )}
                          {l.item.is_available === false && (
                            <p className="mt-1.5 rounded-lg border border-chili/40 bg-chili/10 px-2.5 py-1 text-[11px] font-bold text-chili">
                              Not available â€” remove it to continue
                            </p>
                          )}
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </motion.ul>
              )}
            </div>

            {detailed.length > 0 && (
              <div className="border-t border-cream/10 bg-coal/60 p-4">
                {(() => {
                  const subtotal = total;
                  const free = subtotal >= freeDeliveryAt;
                  const away = freeDeliveryAt - subtotal;
                  return (
                    <div className="mb-3 rounded-2xl border border-gold/25 bg-gold/5 p-3">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-gold">
                        <Bike className="h-4 w-4" />
                        {free
                          ? "FREE delivery unlocked â€” bhodrolok!"
                          : `${formatINR(away)} away from FREE delivery`}
                      </p>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-night">
                        <motion.div
                          className="h-full rounded-full bg-gradient-to-r from-chili via-gold to-gold"
                          initial={false}
                          animate={{
                            width: `${freeDeliveryAt > 0 ? Math.min(100, Math.round((subtotal / freeDeliveryAt) * 100)) : 100}%`,
                          }}
                          transition={{ type: "spring", damping: 25, stiffness: 200 }}
                        />
                      </div>
                    </div>
                  );
                })()}
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="text-sand/90">
                    Subtotal Â· {visibleCount} item{visibleCount === 1 ? "" : "s"}
                  </span>
                  <span className="font-display text-2xl font-black text-gold">
                    {formatINR(total)}
                  </span>
                </div>
                <p className="mb-3 text-[11px] text-sand/90">
                  + {total >= freeDeliveryAt ? "FREE" : formatINR(deliveryFee)} delivery Â·
                  pay on arrival
                </p>
                {unavailable.length > 0 ? (
                  <div className="rounded-2xl border border-chili/40 bg-chili/10 px-4 py-3.5 text-center">
                    <p className="text-sm font-bold text-chili">
                      {unavailable.length} item{unavailable.length === 1 ? "" : "s"} no
                      longer available
                    </p>
                    <p className="mt-1 text-xs text-sand/90">
                      Remove {unavailable.length === 1 ? "it" : "them"} to check out.
                    </p>
                  </div>
                ) : acceptingOrders ? (
                  <Link
                    href="/checkout"
                    onClick={closeCart}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-gold py-4 font-black uppercase tracking-wider text-[#221809] shadow-xl shadow-gold/25 transition hover:brightness-110 active:scale-[0.98]"
                  >
                    Checkout <ArrowRight className="h-4 w-4" strokeWidth={3} />
                  </Link>
                ) : (
                  <div className="rounded-2xl border border-chili/40 bg-chili/10 px-4 py-3.5 text-center">
                    <p className="text-sm font-bold text-chili">
                      We are not taking orders right now
                    </p>
                    {closedNote && (
                      <p className="mt-1 text-xs text-sand/90">{closedNote}</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
