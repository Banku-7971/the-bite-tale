"use client";

import type { ReactNode } from "react";
import { Suspense } from "react";
import { CartProvider } from "@/lib/cart";
import type { MenuItem } from "@/lib/dishes";
import Navbar from "./Navbar";
import Footer from "./Footer";
import CartDrawer from "./CartDrawer";
import PageTransition from "./PageTransition";

export default function SiteShell({
  menu,
  year,
  children,
}: {
  menu: MenuItem[];
  year: number;
  children: ReactNode;
}) {
  return (
    <CartProvider>
      <Navbar />
      <main className="min-h-[70vh] flex-1">
        <Suspense fallback={<>{children}</>}>
          <PageTransition>{children}</PageTransition>
        </Suspense>
      </main>
      <Footer year={year} />
      <CartDrawer menu={menu} />
    </CartProvider>
  );
}
