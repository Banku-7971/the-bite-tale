"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Bike, Minus, Plus, Trash2, X } from "lucide-react";
import { useCart } from "@/lib/cart";
import { formatINR, type MenuItem } from "@/lib/dishes";
import { VegMark } from "./DishCard";

const FREE_DELIVERY_AT = 499;
const DELIVERY_FEE = 29;

export default function CartDrawer({ menu, quote }: { menu: MenuItem[]; quote: string }) {
  const { lines, isOpen, closeCart, setQty, remove, count } = useCart();
  const byId = new Map(menu.map((m) => [m.id, m]));
  const detailed = lines
    .map((l) => ({ ...l, item: byId.get(l.id) }))
    .filter((l) => l.item);
  const total = detailed.reduce(
    (n, l) => n + l.item!.price_inr * l.qty,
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
            className="fixed right-0 top-0 z-[80] flex h-full w-full max-w-md flex-col border-l border-white/10 bg-coal"
          >
            <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-gold/10 via-transparent to-chili/10 p-4">
              <div>
                <h2 className="font-display text-xl font-black">
                  Your Thali{" "}
                  <span className="rounded-full bg-gold px-2.5 py-0.5 align-middle text-sm text-night">
                    {count}
                  </span>
                </h2>
                <p className="mt-0.5 text-xs text-sand/55">
                  {count === 0 ? "ekhono khali — fix that below" : "pet pujo loading…"}
                </p>
              </div>
              <button
                onClick={closeCart}
                className="grid h-9 w-9 place-items-center rounded-full bg-cream/5 transition hover:bg-cream/10"
                aria-label="Close cart"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="nice-scroll flex-1 overflow-y-auto p-4">
              {detailed.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-3 overflow-y-auto px-6 py-8 text-center">
                  <p className="speech-bubble rounded-full bg-night px-4 py-1.5 text-sm font-bold text-gold shadow-xl">
                    ekhono khali?
                  </p>
                  <div className="thali-art mt-1" aria-hidden="true">
                    <span className="thali-diya" />
                  </div>
                  <p className="font-display text-3xl font-black leading-tight">
                    Adda plans tonight?
                    <br />
                    Bring food.
                  </p>
                  <p className="max-w-60 text-sm italic leading-relaxed text-gold/90">
                    “{quote}”
                  </p>
                  <Link
                    href="/shop"
                    onClick={closeCart}
                    className="mt-1 flex items-center gap-2 rounded-full bg-gold px-7 py-3 text-sm font-bold uppercase tracking-wider text-night shadow-xl shadow-gold/25 transition hover:bg-cream"
                  >
                    Order for adda <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                  </Link>
                  <div className="mt-3 flex w-full items-center gap-3 text-[11px] font-bold uppercase tracking-[0.2em] text-sand/40">
                    <span className="h-px flex-1 bg-white/10" />
                    Or start with
                    <span className="h-px flex-1 bg-white/10" />
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    <Link
                      href="/shop?best=1"
                      onClick={closeCart}
                      className="rounded-full border border-white/15 px-4 py-2 text-xs font-bold text-sand/80 transition hover:border-gold/60 hover:text-gold"
                    >
                      House specials
                    </Link>
                    <Link
                      href="/shop?veg=1"
                      onClick={closeCart}
                      className="rounded-full border border-white/15 px-4 py-2 text-xs font-bold text-sand/80 transition hover:border-gold/60 hover:text-gold"
                    >
                      Veg picks
                    </Link>
                    <Link
                      href="/shop?max=200"
                      onClick={closeCart}
                      className="rounded-full border border-white/15 px-4 py-2 text-xs font-bold text-sand/80 transition hover:border-gold/60 hover:text-gold"
                    >
                      Under ₹200
                    </Link>
                  </div>
                  <p className="mt-1 text-[10px] font-bold uppercase leading-relaxed tracking-[0.14em] text-sand/35">
                    Delivering across Kolkata
                    <br />
                    Salt Lake · Park Street · Behala &amp; beyond
                  </p>
                </div>
              ) : (
                <motion.ul layout className="space-y-3">
                  <AnimatePresence initial={false}>
                    {detailed.map((l) => (
                      <motion.li
                        key={l.id}
                        layout
                        initial={{ opacity: 0, x: 60, scale: 0.96 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, x: 80, scale: 0.94 }}
                        transition={{ type: "spring", damping: 26, stiffness: 320 }}
                        className="flex gap-3 rounded-3xl border border-white/10 bg-card p-3 shadow-lg shadow-black/20"
                      >
                        <Link
                          href={`/dish/${l.item!.slug}`}
                          onClick={closeCart}
                          className="relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-2xl bg-coal"
                        >
                          {l.item!.image_url ? (
                            <Image
                              src={l.item!.image_url}
                              alt={l.item!.name}
                              fill
                              sizes="64px"
                              className="object-cover"
                            />
                          ) : (
                            <span className="font-display text-2xl font-black text-gold/70">
                              {l.item!.name.charAt(0)}
                            </span>
                          )}
                        </Link>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="flex items-center gap-1.5 text-sm font-bold leading-snug">
                              <VegMark veg={l.item!.is_veg} />
                              <Link
                                href={`/dish/${l.item!.slug}`}
                                onClick={closeCart}
                                className="truncate transition hover:text-gold"
                              >
                                {l.item!.name}
                              </Link>
                            </p>
                            <button
                              onClick={() => remove(l.id)}
                              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-sand/40 transition hover:bg-chili/20 hover:text-chili"
                              aria-label="Remove item"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <div className="mt-2 flex items-center justify-between">
                            <div className="flex items-center gap-1 rounded-full bg-gold p-1 text-night shadow-md shadow-gold/20">
                              <button
                                onClick={() => setQty(l.id, l.qty - 1)}
                                className="grid h-6 w-6 place-items-center rounded-full transition hover:bg-night/15 active:scale-90"
                                aria-label="Decrease"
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
                                onClick={() => setQty(l.id, l.qty + 1)}
                                className="grid h-6 w-6 place-items-center rounded-full transition hover:bg-night/15 active:scale-90"
                                aria-label="Increase"
                              >
                                <Plus className="h-3.5 w-3.5" strokeWidth={3} />
                              </button>
                            </div>
                            <p className="text-sm font-black">
                              {formatINR(l.item!.price_inr * l.qty)}
                            </p>
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </motion.ul>
              )}
            </div>

            {detailed.length > 0 && (
              <div className="border-t border-white/10 bg-coal/60 p-4">
                {(() => {
                  const subtotal = total;
                  const free = subtotal >= FREE_DELIVERY_AT;
                  const away = FREE_DELIVERY_AT - subtotal;
                  return (
                    <div className="mb-3 rounded-2xl border border-gold/25 bg-gold/5 p-3">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-gold">
                        <Bike className="h-4 w-4" />
                        {free
                          ? "FREE delivery unlocked — bhodrolok!"
                          : `${formatINR(away)} away from FREE delivery`}
                      </p>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-night">
                        <motion.div
                          className="h-full rounded-full bg-gradient-to-r from-chili via-gold to-gold"
                          initial={false}
                          animate={{
                            width: `${Math.min(100, Math.round((subtotal / FREE_DELIVERY_AT) * 100))}%`,
                          }}
                          transition={{ type: "spring", damping: 25, stiffness: 200 }}
                        />
                      </div>
                    </div>
                  );
                })()}
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="text-sand/70">
                    Subtotal · {count} item{count === 1 ? "" : "s"}
                  </span>
                  <span className="font-display text-2xl font-black text-gold">
                    {formatINR(total)}
                  </span>
                </div>
                <p className="mb-3 text-[11px] text-sand/50">
                  + {total >= FREE_DELIVERY_AT ? "FREE" : formatINR(DELIVERY_FEE)} delivery ·
                  pay on arrival
                </p>
                <Link
                  href="/checkout"
                  onClick={closeCart}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-gold py-4 font-black uppercase tracking-wider text-night shadow-xl shadow-gold/25 transition hover:bg-cream active:scale-[0.98]"
                >
                  Checkout <ArrowRight className="h-4 w-4" strokeWidth={3} />
                </Link>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
