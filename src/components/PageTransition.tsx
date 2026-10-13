"use client";

import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import type { ReactNode } from "react";

// Maxed-out route transition, replayed on every navigation:
// three staggered color panels sweep in with the logo, hold, sweep out,
// and the new page rises in only after the cover lands.
const PANELS = [
  { bg: "#d9481f", delay: 0 },
  { bg: "#b97a0a", delay: 0.07 },
  { bg: "#131009", delay: 0.14 },
];

export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <>
      <div key={`bar-${pathname}`} className="page-progress" aria-hidden="true" />
      <div key={`wipe-${pathname}`} className="pointer-events-none fixed inset-0 z-[90]" aria-hidden="true">
        {PANELS.map((p, i) => (
          <motion.div
            key={i}
            className="absolute inset-0 grid place-items-center"
            style={{ background: p.bg }}
            initial={{ x: "-101%" }}
            animate={{ x: ["-101%", "0%", "0%", "101%"] }}
            transition={{ duration: 1.05, times: [0, 0.35, 0.55, 1], delay: p.delay, ease: [0.65, 0, 0.35, 1] }}
          >
            {i === 2 && (
              <motion.div
                className="flex flex-col items-center gap-3"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: [0, 1, 1, 0], scale: [0.8, 1, 1, 1.05] }}
                transition={{ duration: 1.05, times: [0, 0.35, 0.6, 1], delay: p.delay }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo.jpg"
                  alt=""
                  className="h-20 w-20 rounded-full object-cover shadow-2xl"
                />
                <p className="text-[11px] font-black uppercase tracking-[0.4em] text-gold">
                  The Bite Tale
                </p>
              </motion.div>
            )}
          </motion.div>
        ))}
      </div>
      <motion.div
        key={`page-${pathname}`}
        initial={{ opacity: 0, y: 30, scale: 0.985, filter: "blur(6px)" }}
        animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
        transition={{ duration: 0.45, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </>
  );
}
