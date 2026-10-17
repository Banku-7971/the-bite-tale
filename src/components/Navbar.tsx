"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { House, Info, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { useCart } from "@/lib/cart";
import AccountButton from "./AccountButton";
import ScrollProgress from "./ScrollProgress";
import { AnimeNavBar, type NavItem } from "./ui/anime-navbar";

// Hydration-safe mount check (cart counts come from localStorage, which the
// server never sees — gating the badge avoids a server/client mismatch).
const emptySubscribe = () => () => {};
const hasMounted = () => true;
const notMounted = () => false;

// Site navigation as a floating pill with the mascot (ui/anime-navbar),
// plus a standalone circular cart button — the mascot stays a pure nav guide.
// Phones rely on the bottom MobileCartBar for the cart, so the circle is sm+.

export default function Navbar({ hasAnnouncement = false }: { hasAnnouncement?: boolean }) {
  const { count, openCart } = useCart();
  const mounted = useSyncExternalStore(emptySubscribe, hasMounted, notMounted);
  const showBadge = mounted && count > 0;

  const items: NavItem[] = [
    { name: "Home", url: "/", icon: House },
    { name: "Menu", url: "/shop", icon: UtensilsCrossed, match: ["/dish"] },
    { name: "About", url: "/about", icon: Info },
  ];

  return (
    <>
      {/* floating logo chip — only room for it on wide screens */}
      <div className="pointer-events-none fixed left-5 top-4 z-[60] hidden lg:block">
        <Link
          href="/"
          className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-white/10 bg-cream/90 py-1.5 pl-1.5 pr-4 shadow-[0_14px_36px_-18px_rgba(43,33,24,0.6)] backdrop-blur-xl"
          title="The Bite Tale — home"
        >
          <span className="relative h-9 w-9 overflow-hidden rounded-full ring-2 ring-gold/60">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpg" alt="" className="h-full w-full object-cover" />
          </span>
          <span className="font-display text-sm font-semibold text-night">The Bite Tale</span>
        </Link>
      </div>

      <AnimeNavBar
        items={items}
        // clear the announcement strip at scroll-top when one is showing
        className={hasAnnouncement ? "top-10 sm:top-12" : "top-2 sm:top-3"}
        trailing={<AccountButton />}
      />

      {/* standalone cart — same espresso glass as the pill */}
      <div className="pointer-events-none fixed right-4 top-4 z-[60] hidden sm:block sm:right-5">
        <button
          type="button"
          onClick={openCart}
          aria-label={showBadge ? `Open cart, ${count} item${count === 1 ? "" : "s"}` : "Open cart"}
          className="pointer-events-auto relative grid h-12 w-12 place-items-center rounded-full border border-white/10 bg-cream/90 text-night/80 shadow-[0_14px_36px_-18px_rgba(43,33,24,0.6)] backdrop-blur-xl transition hover:bg-cream hover:text-night motion-safe:hover:-translate-y-0.5"
        >
          <ShoppingBag className="h-5 w-5" strokeWidth={2.25} />
          {showBadge && (
            <span
              key={count}
              className="badge-pop absolute -right-0.5 -top-0.5 grid h-5 min-w-[20px] place-items-center rounded-full bg-chili px-1 text-[11px] font-bold text-[#faf3e6] ring-2 ring-cream"
            >
              {count}
            </span>
          )}
        </button>
      </div>

      <ScrollProgress />
    </>
  );
}
