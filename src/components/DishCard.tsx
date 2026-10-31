"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Bike, Check, Minus, Plus, Star, X } from "lucide-react";
import { useCart } from "@/lib/cart";
import { addOnNames, formatINR, unitPrice, type MenuItem } from "@/lib/dishes";

// Hydration-safe "are we in the browser yet?" (no setState-in-effect).
const noSubscribe = () => () => {};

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
  // Stepper lines are the plain-quantity rows (no add-ons) — prices there are
  // the bare dish price. Add-on dishes manage themselves via the sheet below.
  const plainLine = lines.find((l) => l.id === item.id && l.addons.length === 0);
  const [justAdded, setJustAdded] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const popTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (popTimer.current) clearTimeout(popTimer.current); }, []);

  // Stable identity for the sheet: its Escape/scroll-lock effect subscribes
  // on [open, onClose], so a fresh closure every render would thrash it.
  const closeSheet = useCallback(() => setSheetOpen(false), []);

  // A dish the kitchen has switched off stays on the menu — it is just
  // marked "Not available" and cannot be ordered.
  const available = item.is_available !== false;
  const hasAddOns = (item.add_ons?.length ?? 0) > 0;

  function popAdded() {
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
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-sand/85">
          {item.description}
        </p>
        {(item.tags ?? []).length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {(item.tags ?? []).slice(0, 3).map((t) => (
              <span key={t} className="rounded-full bg-cream/10 px-2.5 py-0.5 text-[11px] font-semibold text-sand/90">
                {t}
              </span>
            ))}
          </div>
        )}
        {hasAddOns && (
          <p className="mt-1.5 text-[11px] font-bold uppercase tracking-wider text-gold/80">
            Customisable · {(item.add_ons ?? []).map((a) => a.name).join(" · ")}
          </p>
        )}
        <div className="mt-3 flex items-center justify-between gap-2">
          <Link
            href={`/dish/${item.slug}`}
            className="flex min-w-0 items-center gap-2 text-xs font-bold text-sand/90 transition hover:text-gold"
          >
            <span className="shrink-0 text-[11px] font-black uppercase tracking-[0.2em] text-gold/80">
              {typeof index === "number" ? `N°${String(index + 1).padStart(2, "0")}` : "TBT"}
            </span>
            <span className="flex items-center gap-1 truncate">
              <Bike className="h-3.5 w-3.5 shrink-0" /> Free delivery over ₹499 · full
              story
              <ArrowRight className="h-3 w-3 shrink-0" />
            </span>
          </Link>
          {!available ? (
            <span className="shrink-0 rounded-full bg-cream/10 px-4 py-1.5 text-sm font-bold text-sand/85">
              Not available
            </span>
          ) : hasAddOns ? (
            // Dishes with options open the chooser sheet instead of adding
            // silently — one cart line per bespoke combination.
            <button
              onClick={() => setSheetOpen(true)}
              aria-label={`Add ${item.name} to your cart`}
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
                <span className="flex items-center gap-1">
                  Add <Plus className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
              )}
            </button>
          ) : !plainLine ? (
            <button
              onClick={() => {
                if (!available) return;
                add(item.id);
                popAdded();
              }}
              aria-label={`Add ${item.name} to your cart`}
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
                onClick={() => setQty(item.id, plainLine.qty - 1)}
                className="grid h-6 w-6 place-items-center rounded-full transition hover:bg-night/15"
                aria-label={`One fewer ${item.name}`}
              >
                <Minus className="h-3.5 w-3.5" strokeWidth={3} />
              </button>
              <span className="min-w-6 text-center text-sm font-bold">
                {plainLine.qty}
              </span>
              <button
                onClick={() => setQty(item.id, plainLine.qty + 1)}
                className="grid h-6 w-6 place-items-center rounded-full transition hover:bg-night/15"
                aria-label={`One more ${item.name}`}
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={3} />
              </button>
            </div>
          )}
        </div>
      </div>

      {hasAddOns && (
        <AddOnSheet
          item={item}
          open={sheetOpen}
          onClose={closeSheet}
          onAdded={popAdded}
        />
      )}
    </article>
  );
}

/**
 * Add-on chooser: tick the extras, watch the total move, then
 * push one line into the cart. Only add-on IDs travel to the server — the
 * database re-prices everything, so the sheet can never lie about money.
 */
export function AddOnSheet({
  item,
  open,
  onClose,
  onAdded,
}: {
  item: MenuItem;
  open: boolean;
  onClose: () => void;
  onAdded?: () => void;
}) {
  const { add, lines } = useCart();
  const closeRef = useRef<HTMLButtonElement>(null);
  const addOns = item.add_ons ?? [];

  const [chosen, setChosen] = useState<string[]>([]);
  const [qty, setQtyLocal] = useState(1);
  // Exit animation: the sheet stays mounted while it animates out, then
  // unmounts and only then reports closed (mirrors AnimatePresence behaviour).
  const [closing, setClosing] = useState(false);

  function requestClose() {
    setClosing(true);
  }

  function finalizeClose() {
    // Order matters: tell the parent first so `open` flips to false. If we
    // cleared `closing` first, an un-batched render would flip the sheet
    // back to its "open" class for one frame and re-animate it in.
    onClose();
    setClosing(false);
  }

  useEffect(() => {
    if (!closing) return;
    const t = setTimeout(finalizeClose, 280); // failsafe if the event is missed
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closing]);

  // The overlay mounts into <body> via a portal. Why: the card it lives in
  // carries a hover transform and overflow clip — a transformed ancestor
  // becomes the containing block for `position: fixed`, so without the
  // portal the sheet squeezes into the card's box and snaps back and forth
  // between card-box and viewport as the hover state toggles. Portalled to
  // the body, the sheet always covers the screen, no matter what animates
  // underneath. null on the server / before hydration.
  const portalNode = useSyncExternalStore(
    noSubscribe,
    () => document.body,
    () => null
  );

  // Escape closes the sheet; focus lands on the close button so keyboard
  // users are never trapped. Background scroll locks while it is open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        requestClose();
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, onClose]);

  function toggle(id: string) {
    setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  }

  function submit() {
    add(item.id, qty, chosen);
    setChosen([]);
    setQtyLocal(1);
    // Defer close/added to let the button press + exit animation start
    // before the parent re-renders. Prevents flicker/glitch.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        requestClose();
        onAdded?.();
      });
    });
  }

  const total = unitPrice(item, chosen) * qty;
  const inCart = lines
    .filter((l) => l.id === item.id && l.addons.length > 0)
    .slice(0, 3);

  // CSS classes for enter/exit (defined in globals.css). The exit animation is
  // keyed off `closing`, NOT `open`: the parent only flips `open` to false
  // after the exit has finished, so keying off `open` would never play it.
  const scrimClass = `pointer-events-auto absolute inset-0 bg-black/60 backdrop-blur-sm ${closing ? "scrim-out" : "scrim-in"}`;
  const sheetClass = `pointer-events-auto relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-cream/10 bg-coal shadow-2xl sm:max-w-md sm:rounded-3xl ${closing ? "sheet-out" : "sheet-in"}`;

  // Mount ONLY while the sheet is open or animating out. Rendering it always
  // would stack one overlay per dish on the menu page (a black wall of
  // scrims with the last dish's sheet on top).
  if (!portalNode) return null;
  if (!open && !closing) return null;

  const sheet = (
    <div className="pointer-events-none fixed inset-0 z-[95] flex items-end justify-center sm:items-center">
      <div
        className={scrimClass}
        onClick={requestClose}
        aria-hidden="true"
      />
      <div
        className={sheetClass}
        role="dialog"
        aria-modal="true"
        aria-label={`Add extras to ${item.name}`}
        onAnimationEnd={(e) => {
          // Only the sheet's own exit animation counts — child animations
          // bubble up here too.
          if (closing && e.target === e.currentTarget) finalizeClose();
        }}
      >
        {/* header */}
        <div className="flex items-center justify-between gap-3 border-b border-cream/10 bg-gradient-to-r from-gold/10 via-transparent to-chili/10 p-4">
          <div className="flex min-w-0 items-center gap-3">
            <VegMark veg={item.is_veg} />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{item.name}</p>
              <p className="text-xs text-sand/90">
                Base {formatINR(item.price_inr)} · made once you order
              </p>
            </div>
          </div>
          <button
            ref={closeRef}
            onClick={requestClose}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-cream/5 transition hover:bg-cream/10"
            aria-label="Close add-ons"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="nice-scroll flex-1 overflow-y-auto p-4">
          <p className="text-[11px] font-black uppercase tracking-[0.18em] text-gold/90">
            Make it heartier
          </p>
          <div className="mt-3 space-y-2">
            {addOns.map((a) => {
              const on = chosen.includes(a.id);
              return (
                <button
                  key={a.id}
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => toggle(a.id)}
                  className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition ${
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

          <label className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-cream/15 bg-night/40 px-4 py-3">
            <span className="text-sm font-bold">Quantity</span>
            <span className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQtyLocal((q) => Math.max(1, q - 1))}
                aria-label="One fewer"
                className="grid h-7 w-7 place-items-center rounded-full border border-cream/20 transition hover:bg-cream/10 active:scale-90"
              >
                <Minus className="h-3.5 w-3.5" strokeWidth={3} />
              </button>
              <span className="min-w-6 text-center text-sm font-black">{qty}</span>
              <button
                type="button"
                onClick={() => setQtyLocal((q) => Math.min(20, q + 1))}
                aria-label="One more"
                className="grid h-7 w-7 place-items-center rounded-full border border-cream/20 transition hover:bg-cream/10 active:scale-90"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={3} />
              </button>
            </span>
          </label>

          {inCart.length > 0 && (
            <div className="mt-4 rounded-2xl border border-cream/10 bg-night/40 px-4 py-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-sand/90">
                Already in your cart
              </p>
              <ul className="mt-1.5 space-y-1">
                {inCart.map((l) => (
                  <li key={l.addons.join("+") || "plain"} className="text-xs text-sand/90">
                    <span className="font-bold text-cream">{l.qty}×</span>{" "}
                    {addOnNames(item, l.addons) || "Plain"}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="border-t border-cream/10 p-4">
          <button
            onClick={submit}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-gold py-3.5 font-black uppercase tracking-wider text-[#221809] shadow-xl shadow-gold/25 transition hover:brightness-110 active:scale-[0.98]"
          >
            Add {qty > 1 ? `${qty} ` : ""}to cart · {formatINR(total)}
          </button>
          <p className="mt-2 text-center text-[10px] font-bold uppercase tracking-[0.14em] text-sand/85">
            Prices verified on our server at checkout
          </p>
        </div>
      </div>
    </div>
  );

  // SSR-safe: the portal target only exists in the browser, and the sheet is
  // closed during hydration anyway (it opens on user click).
  return createPortal(sheet, portalNode);
}
