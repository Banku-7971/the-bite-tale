"use client";

import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import type { ReactNode } from "react";

// Full-screen lift transition, replayed on every navigation: a night panel
// rises with a gold leading edge and giant outlined type, holds, lifts away,
// and the new page springs in only after the cover lands.
export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <>
      <div key={`bar-${pathname}`} className="page-progress" aria-hidden="true" />
      <div key={`lift-${pathname}`} className="pointer-events-none fixed inset-0 z-[90]" aria-hidden="true">
        <motion.div
          className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[#131009]"
          initial={{ y: "100%" }}
          animate={{ y: ["100%", "0%", "0%", "-100%"] }}
          transition={{ duration: 1.1, times: [0, 0.36, 0.58, 1], ease: [0.65, 0, 0.35, 1] }}
        >
          <motion.div
            className="flex flex-col items-center gap-4"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: [0, 1, 1, 0], y: [24, 0, 0, -24] }}
            transition={{ duration: 1.1, times: [0, 0.3, 0.62, 1] }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.jpg"
              alt=""
              className="h-20 w-20 rounded-full object-cover shadow-2xl shadow-gold/20 ring-2 ring-gold/60"
            />
            <p className="font-display text-[16vw] font-black leading-none tracking-tight text-transparent sm:text-[9rem]" style={{ WebkitTextStroke: "2px rgba(233,163,25,0.55)" }}>
              KHAO
            </p>
            <p className="text-[11px] font-black uppercase tracking-[0.45em] text-gold">
              Pet pujo loading
            </p>
          </motion.div>
          <span className="absolute left-0 top-0 h-1.5 w-full bg-gradient-to-r from-chili via-gold to-gold" />
        </motion.div>
      </div>
      <motion.div
        key={`page-${pathname}`}
        initial={{ opacity: 0, y: 44, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, delay: 0.65, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </>
  );
}
