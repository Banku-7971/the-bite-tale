"use client";

import { useEffect, useState } from "react";

// Thin gold reading-progress line pinned to the very top of the viewport
// (the header it used to sit on is now the floating pill navbar).
// Pure transform updates on scroll (no layout thrash), hidden at the very top.
export default function ScrollProgress() {
  const [pct, setPct] = useState(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      setPct(max > 4 ? Math.min(1, doc.scrollTop / max) : 0);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px] overflow-hidden"
    >
      <div
        className="h-full origin-left bg-gradient-to-r from-golddeep via-gold to-[#f2c14e] shadow-[0_0_14px_rgba(184,122,8,0.65)] transition-opacity duration-300"
        style={{
          transform: `scaleX(${pct})`,
          opacity: pct > 0.01 ? 1 : 0,
        }}
      />
    </div>
  );
}
