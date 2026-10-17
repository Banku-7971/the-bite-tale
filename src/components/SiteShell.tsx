"use client";

import type { ReactNode } from "react";
import { Megaphone } from "lucide-react";
import { CartProvider } from "@/lib/cart";
import type { MenuItem } from "@/lib/dishes";
import type { FestivalState } from "@/lib/festivals";
import { DEFAULT_SETTINGS, type SiteSettings } from "@/lib/settings-shared";
import Navbar from "./Navbar";
import Footer from "./Footer";
import CartDrawer from "./CartDrawer";
import MobileCartBar from "./MobileCartBar";
import PageTransition from "./PageTransition";
import FestivalBanner from "./FestivalBanner";
import FestivalEffects from "./FestivalEffects";
import FestivalTheme from "./FestivalTheme";
import EmberField from "./EmberField";

export default function SiteShell({
  menu,
  year,
  festival,
  settings,
  children,
}: {
  menu: MenuItem[];
  year: number;
  festival: FestivalState;
  settings: SiteSettings | null;
  children: ReactNode;
}) {
  const s = settings ?? DEFAULT_SETTINGS;

  return (
    <CartProvider>
      <FestivalTheme id={festival.id} />
      <EmberField />
      <FestivalEffects festival={festival} />
      <FestivalBanner festival={festival} />
      {s.announcement && (
        <div className="relative z-50 border-b border-gold/30 bg-gold/15">
          <p className="mx-auto flex max-w-6xl items-center justify-center gap-2 px-4 py-2 text-center text-xs font-bold uppercase tracking-[0.14em] text-gold">
            <Megaphone className="h-3.5 w-3.5 shrink-0" />
            {s.announcement}
          </p>
        </div>
      )}
      <Navbar hasAnnouncement={Boolean(s.announcement)} />
      <main className="min-h-[70vh] flex-1 pt-16">
        <PageTransition>{children}</PageTransition>
      </main>
      <Footer
        year={year}
        phone={s.phone}
        address={s.address}
        hours={s.hours}
        fssai={s.fssai}
      />
      <CartDrawer
        menu={menu}
        festival={festival}
        deliveryFee={s.deliveryFee}
        freeDeliveryAt={s.freeDeliveryAt}
      />
      <MobileCartBar menu={menu} />
    </CartProvider>
  );
}
