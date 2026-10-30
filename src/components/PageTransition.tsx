"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// Full-screen lift transition, replayed on every navigation: a night panel
// rises with a gold leading edge and giant outlined type, holds, lifts away,
// and the new page springs in only after the cover lands. Pure CSS — the
// timings mirror the original JS animation exactly.
export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <>
      <div key={`bar-${pathname}`} className="page-progress" aria-hidden="true" />
      <div key={`lift-${pathname}`} className="pointer-events-none fixed inset-0 z-[90]" aria-hidden="true">
        <div className="cover-panel absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#131009]">
          <div className="cover-content flex flex-col items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-boot.jpg"
              alt=""
              className="h-20 w-20 rounded-full object-cover shadow-2xl shadow-gold/20 ring-2 ring-gold/60"
            />
            <p className="font-display text-[16vw] font-black leading-none tracking-tight text-transparent sm:text-[9rem]" style={{ WebkitTextStroke: "2px rgba(233,163,25,0.55)" }}>
              KHAO
            </p>
            <p className="text-[11px] font-black uppercase tracking-[0.45em] text-gold">
              Pet pujo loading
            </p>
          </div>
          <span className="absolute left-0 top-0 h-1.5 w-full bg-gradient-to-r from-chili via-gold to-gold" />
        </div>
      </div>
      <div key={`page-${pathname}`} className="page-enter">
        {children}
      </div>
    </>
  );
}
