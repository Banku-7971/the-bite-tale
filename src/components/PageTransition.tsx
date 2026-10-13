"use client";

import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import type { ReactNode } from "react";

// Awwwards-style route transition, replayed on every navigation:
// a gold curtain sweeps across with the logo, then the new page rises in.
// Keyed by pathname; pathname hooks already sit inside Suspense in SiteShell.
export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <>
      <div key={`bar-${pathname}`} className="page-progress" aria-hidden="true" />
      <div key={`curtain-${pathname}`} className="page-curtain" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.jpg" alt="" />
      </div>
      <motion.div
        key={`page-${pathname}`}
        initial={{ opacity: 0, y: 26 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.45, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </>
  );
}
