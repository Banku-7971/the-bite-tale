"use client";

import type { ReactNode } from "react";
import { Suspense } from "react";
import { CartProvider } from "@/lib/cart";
import type { MenuItem } from "@/lib/dishes";
import type { FestivalState } from "@/lib/festivals";
import Navbar from "./Navbar";
import Footer from "./Footer";
import CartDrawer from "./CartDrawer";
import PageTransition from "./PageTransition";
import FestivalBanner from "./FestivalBanner";
import FestivalEffects from "./FestivalEffects";
import FestivalTheme from "./FestivalTheme";
import EmberField from "./EmberField";

export default function SiteShell({
  menu,
  year,
  festival,
  children,
}: {
  menu: MenuItem[];
  year: number;
  festival: FestivalState;
  children: ReactNode;
}) {
  return (
    <CartProvider>
      <FestivalTheme id={festival.id} />
      <EmberField />
      <FestivalEffects festival={festival} />
      <FestivalBanner festival={festival} />
      <Navbar />
      <main className="min-h-[70vh] flex-1">
        <Suspense fallback={<>{children}</>}>
          <PageTransition>{children}</PageTransition>
        </Suspense>
      </main>
      <Footer year={year} />
      <CartDrawer menu={menu} quote={festival.quote} />
    </CartProvider>
  );
}
