"use client";

import { usePathname } from "next/navigation";
import { useMemo, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart";
import { formatINR, unitPrice, type MenuItem } from "@/lib/dishes";

// Hydration-safe "is this a real browser yet?" check (no setState in effects).
const emptySubscribe = () => () => {};
const mounted = () => true;
const notMounted = () => false;

// Thumb-reachable cart summary on phones. Appears the moment the cart has
// items, hides again when empty or on checkout/order pages (no duplicate CTAs).
export default function MobileCartBar({
  menu,
  acceptingOrders = true,
}: {
  menu: MenuItem[];
  acceptingOrders?: boolean;
}) {
  const pathname = usePathname();
  const { lines, count, openCart, isOpen } = useCart();
  const hasMounted = useSyncExternalStore(emptySubscribe, mounted, notMounted);

  const itemsOf = useMemo(() => {
    const m = new Map<string, MenuItem>();
    for (const d of menu) m.set(d.id, d);
    return m;
  }, [menu]);

  const availableOf = useMemo(() => {
    const m = new Map<string, boolean>();
    for (const d of menu) m.set(d.id, d.is_available !== false);
    return m;
  }, [menu]);

  // Add-on aware: each line prices base + its kept add-ons (unknown ids that
  // the kitchen removed fall off quietly).
  const total = lines.reduce((s, l) => {
    const item = itemsOf.get(l.id);
    if (!item || availableOf.get(l.id) === false) return s;
    return s + unitPrice(item, l.addons) * l.qty;
  }, 0);
  const hide =
    !hasMounted ||
    count === 0 ||
    isOpen ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/order");

  return (
    <AnimatePresence>
      {!hide && (
        <motion.div
          initial={{ y: 90, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 90, opacity: 0 }}
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
          className="fixed inset-x-0 bottom-0 z-40 border-t border-gold/30 bg-white/95 px-4 py-3 shadow-[0_-14px_40px_-18px_rgba(122,90,40,0.55)] backdrop-blur-xl sm:hidden"
        >
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sand/85">
                <ShoppingBag className="h-3.5 w-3.5 text-gold" />
                {count} {count === 1 ? "item" : "items"}
              </p>
              <p className="font-display text-lg font-black leading-tight">
                {total > 0 ? formatINR(total) : "â€”"}
              </p>
            </div>
            <button
              onClick={openCart}
              className={`shrink-0 rounded-full px-6 py-3 text-sm font-bold transition active:scale-95 ${
                acceptingOrders
                  ? "bg-gold text-[#221809] shadow-lg shadow-gold/30"
                  : "bg-cream/10 text-sand/85"
              }`}
            >
              {acceptingOrders ? "View cart" : "Kitchen closed"}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
