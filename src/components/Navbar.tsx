"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart";
import AccountButton from "./AccountButton";
import ScrollProgress from "./ScrollProgress";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/about", label: "About" },
];

// A link is "current" for its own path and for anything nested under it.
function isCurrent(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();
  return (
    <>
      {LINKS.map((l) => {
        const current = isCurrent(pathname, l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={current ? "page" : undefined}
            className={
              mobile
                ? `rounded-full px-4 py-1.5 text-sm font-medium ${
                    current ? "bg-cream/10 text-cream" : "text-sand/70"
                  }`
                : `rounded-full px-4 py-2 text-sm font-medium transition ${
                    current
                      ? "bg-cream/10 text-cream"
                      : "text-sand/70 hover:bg-cream/5 hover:text-cream"
                  }`
            }
          >
            {l.label}
          </Link>
        );
      })}
    </>
  );
}

export default function Navbar() {
  const { count, openCart } = useCart();

  return (
    <header className="sticky top-0 z-50 border-b border-cream/10 bg-[#faf3e6]/85 shadow-[0_12px_35px_-20px_rgba(122,90,40,0.5)] backdrop-blur-xl">
      {/* Keyboard users can jump straight past the nav. */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-[100] focus:rounded-full focus:bg-gold focus:px-5 focus:py-2 focus:text-sm focus:font-bold focus:text-[#221809]"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full shadow-lg shadow-gold/20 ring-2 ring-gold/60">
            <Image src="/logo.jpg" alt="The Bite Tale logo" fill sizes="40px" className="object-cover" />
          </span>
          <span className="leading-tight">
            <span className="font-display block text-lg font-semibold tracking-tight">
              The Bite Tale
            </span>
            <span className="block text-[10px] font-medium uppercase tracking-[0.22em] text-sand/60">
              Kolkata Cloud Kitchen
            </span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 sm:flex">
          <NavLinks />
        </nav>

        <div className="flex items-center gap-2">
          <AccountButton />
          <button
            onClick={openCart}
            className="relative grid h-10 w-10 place-items-center rounded-full border border-cream/15 bg-cream/5 transition hover:bg-cream/10"
            aria-label={
              count > 0 ? `Open cart, ${count} item${count === 1 ? "" : "s"}` : "Open cart"
            }
          >
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && (
              <span
                key={count}
                aria-hidden="true"
                className="badge-pop absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-[11px] font-bold text-[#221809] shadow-sm"
              >
                {count}
              </span>
            )}
          </button>
          <Link
            href="/shop"
            className="hidden rounded-full bg-gold px-5 py-2.5 text-sm font-bold text-[#221809] shadow-lg shadow-gold/25 transition hover:brightness-110 sm:block"
          >
            Order Now
          </Link>
        </div>
      </div>

      {/* mobile links */}
      <nav aria-label="Main (mobile)" className="flex items-center justify-center gap-1 border-t border-cream/5 px-4 py-2 sm:hidden">
        <NavLinks mobile />
      </nav>
      <ScrollProgress />
    </header>
  );
}
