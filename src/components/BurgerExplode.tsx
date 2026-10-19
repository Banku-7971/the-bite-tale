"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/**
 * Scroll-linked image sequence (the "Apple product page" technique).
 * Draws pre-decoded WebP frames onto a <canvas> — never <img> tags — and maps
 * scroll position to a frame index inside a tall pinned section.
 *
 * FRAMES: /public/frames/frame-001.webp .. frame-120.webp (1280x720)
 */

const TOTAL_FRAMES = 120;

/** SECTION TUNING — this is the speed dial. Higher = slower animation. */
const SCROLL_VH = 400;

const frameSrc = (n: number) =>
  `/frames/frame-${String(n).padStart(3, "0")}.webp`;

// --- Media queries via useSyncExternalStore: SSR-safe, no setState-in-effect ---
function createQueryStore(query: string) {
  return {
    subscribe: (cb: () => void) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    getSnapshot: () => window.matchMedia(query).matches,
    getServerSnapshot: () => false,
  };
}

const reducedStore = createQueryStore("(prefers-reduced-motion: reduce)");

export default function BurgerExplode() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imagesRef = useRef<HTMLImageElement[]>([]);
  const drawnRef = useRef(-1); // last painted index, so we skip no-op repaints
  const rafRef = useRef(0);

  // `step` travels with the counters, so when the breakpoint flips the old
  // counts are treated as stale (derived below) instead of setState-resetting.
  const [load, setLoad] = useState({ step: 1, done: 0, ready: false });
  const [isMobile, setIsMobile] = useState(false);

  const reduced = useSyncExternalStore(
    reducedStore.subscribe,
    reducedStore.getSnapshot,
    reducedStore.getServerSnapshot,
  );

  // Mobile (under 768px): use every 2nd frame — 60 downloads instead of 120.
  useEffect(() => {
    const apply = () => setIsMobile(window.innerWidth < 768);
    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, []);

  const step = isMobile ? 2 : 1;
  const count = TOTAL_FRAMES / step;
  // Derived, not stored: a counter from a previous `step` is simply stale.
  const loaded = load.step === step ? load.done : 0;
  const ready = load.step === step && load.ready;

  // --- Preload every frame BEFORE animating; show progress meanwhile. ---
  useEffect(() => {
    let done = 0;
    const imgs: HTMLImageElement[] = [];

    for (let i = 0; i < count; i++) {
      const img = new Image();
      img.decoding = "async";
      img.src = frameSrc(1 + i * step);
      imgs.push(img);
      const onOne = () => {
        done++;
        setLoad({ step, done, ready: done === count });
        if (done === count) {
          imagesRef.current = imgs;
        }
      };
      img.onload = onOne;
      img.onerror = onOne; // don't wedge the loader on a single 404
    }
    return () => {
      imgs.forEach((i) => {
        i.onload = null;
        i.onerror = null;
      });
    };
  }, [count, step]);

  // --- Paint one frame, cover-fit + centred (canvas is full-viewport). ---
  const paint = (idx: number) => {
    const canvas = canvasRef.current;
    const img = imagesRef.current[idx];
    if (!canvas || !img || !img.complete || img.naturalWidth === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
    const w = img.width * scale;
    const h = img.height * scale;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    drawnRef.current = idx;
  };

  // --- Scroll -> frame mapping, driven by rAF (never paint from scroll events).
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      if (drawnRef.current >= 0) paint(drawnRef.current); // repaint same frame
    };

    const tick = () => {
      if (ready && !reduced) {
        // progress 0..1 across the pinned scroll. index = progress * lastFrame.
        // Same frames over more scroll (bigger SCROLL_VH) = slower animation.
        const scrollable = section.offsetHeight - window.innerHeight;
        const rect = section.getBoundingClientRect();
        const progress =
          scrollable <= 0 ? 0 : Math.min(1, Math.max(0, -rect.top / scrollable));
        const idx = Math.round(progress * (imagesRef.current.length - 1));
        if (idx !== drawnRef.current) paint(idx); // repaint ONLY on change
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    resize();
    window.addEventListener("resize", resize);
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
    };
  }, [ready, reduced]);

  // Static single frame for reduced motion — no pin, no scroll trap.
  useEffect(() => {
    if (!reduced || !ready) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(r.width * dpr));
    canvas.height = Math.max(1, Math.round(r.height * dpr));
    paint(0);
  }, [reduced, ready]);

  const progress = count ? loaded / count : 0;

  if (reduced) {
    return (
      <section className="relative bg-night">
        <canvas
          ref={canvasRef}
          className="block h-[56vw] max-h-[70vh] w-full mix-blend-multiply"
          aria-label="A cheeseburger layered with lettuce, tomato, onion and sauce"
        />
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      className="relative bg-night"
      style={{ height: `${SCROLL_VH}vh` }}
      aria-label="Burger ingredient sequence"
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden bg-night">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full mix-blend-multiply"
          aria-hidden="true"
        />

        {/* Loading state — thin gold bar + count, premium not playful. */}
        {!ready && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-5 bg-night">
            <p className="font-display text-2xl italic tracking-tight text-cream">
              The Bite Tale
            </p>
            <div className="h-px w-44 bg-cream/15">
              <div
                className="h-px bg-gold transition-[width] duration-200"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
            <p className="font-sans text-[11px] uppercase tracking-[0.3em] text-sand">
              {Math.round(progress * 100)}%
            </p>
          </div>
        )}

        {/* Caption fades out as the burger comes apart. */}
        <div
          className="pointer-events-none absolute inset-x-0 top-[14vh] z-[5] text-center transition-opacity duration-300"
          style={{ opacity: ready ? Math.max(0, 1 - progress * 2.4) : 0 }}
        >
          <p className="font-sans text-[11px] uppercase tracking-[0.35em] text-sand">
            Built layer by layer
          </p>
          <h2 className="mt-3 font-display text-4xl italic tracking-tight text-cream sm:text-6xl">
            Every layer, fresh
          </h2>
        </div>

        {/* Scroll hint — dissolves once you start. */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-10 z-[5] flex justify-center transition-opacity duration-500"
          style={{ opacity: ready ? Math.max(0, 1 - progress * 8) : 0 }}
        >
          <span className="font-sans text-[10px] uppercase tracking-[0.4em] text-sand">
            Scroll ↓
          </span>
        </div>
      </div>
    </section>
  );
}
