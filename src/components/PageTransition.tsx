"use client";

import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import type { ReactNode } from "react";

// Cool route transition: gold progress sweep + sliding page entrance.
// Keyed by pathname so it replays on every navigation.
export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <>
      <div key={`bar-${pathname}`} className="page-progress" aria-hidden="true" />
      <motion.div
        key={`page-${pathname}`}
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </>
  );
}
