"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";

// The 3D layer lives behind the hero text. It streams in client-only
// (three.js never touches SSR or the SEO HTML) and degrades to the warm
// glow backdrop when WebGL is unavailable.

const HeroScene = dynamic(() => import("./three/HeroScene"), {
  ssr: false,
  loading: () => <div className="absolute inset-0" aria-hidden="true" />,
});

let cachedGL: boolean | null = null;
function supportsWebGL(): boolean {
  if (cachedGL !== null) return cachedGL;
  try {
    const c = document.createElement("canvas");
    cachedGL = !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    cachedGL = false;
  }
  return cachedGL;
}
const sub = () => () => {};
const glClient = () => supportsWebGL();
const glServer = () => true; // SSR: show the loader slot; client decides for real

export default function Hero3D() {
  const webgl = useSyncExternalStore(sub, glClient, glServer);
  const pointer = useRef({ x: 0, y: 0 });
  const startRef = useRef<number | null>(null);

  const reduced = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    []
  );

  // measure where the hero sits on the page so scroll progress starts at its top
  useEffect(() => {
    const measure = () => {
      const hero = document.getElementById("hero-3d-anchor");
      if (hero)
        startRef.current =
          hero.getBoundingClientRect().top + window.scrollY;
    };
    measure();
    // fonts/images can shift layout after load — re-measure once settled
    const t = setTimeout(measure, 900);
    window.addEventListener("resize", measure, { passive: true });
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", measure);
    };
  }, []);

  // mouse parallax (desktop only — cheap passive listener)
  useEffect(() => {
    if (reduced) return;
    const onMove = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reduced]);

  if (webgl === false) return null; // keep the CSS glows only

  return (
    <div
      id="hero-3d-anchor"
      className="pointer-events-none absolute inset-0"
      aria-hidden="true"
    >
      <HeroScene
        pointer={pointer}
        startRef={startRef}
        reduced={reduced}
      />
    </div>
  );
}
