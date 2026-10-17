"use client";

import Link from "next/link";
import { House, Info, ShoppingBag, UtensilsCrossed } from "lucide-react";
import { useCart } from "@/lib/cart";
import AccountButton from "./AccountButton";
import ScrollProgress from "./ScrollProgress";
import { AnimeNavBar, type NavItem } from "./ui/anime-navbar";

// Site navigation as a floating pill with the mascot (ui/anime-navbar).
// Replaces the old sticky bar — pages get their top spacing from <main>.

export default function Navbar({ hasAnnouncement = false }: { hasAnnouncement?: boolean }) {
  const { count, openCart } = useCart();

  const items: NavItem[] = [
    { name: "Home", url: "/", icon: House },
    { name: "Menu", url: "/shop", icon: UtensilsCrossed, match: ["/dish"] },
    { name: "Cart", url: "/cart", icon: ShoppingBag, badge: count, action: openCart },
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
      <ScrollProgress />
    </>
  );
}
