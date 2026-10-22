"use client";

import { useEffect, useRef } from "react";

// ─────────────────────────────────────────────────────────────────────────
// EMBER TRAIL — a full cursor effect for The Bite Tale.
//
// The pointer drags a tapering ribbon of warm ember ink across the page,
// sheds sparks that float upward (matching the site's rising-ember
// ambience), and detonates a shockwave ring on every click.
//
// Two layers:
//   • <canvas>  — the trail ribbon, the sparks and the shockwave rings
//   • <div>     — the cursor head (core + warm halo + hover ring)
//
// The head is a DOM element rather than canvas so it keeps its crisp
// sub-pixel edge and its CSS hover transitions. The canvas loop parks
// itself the moment everything has settled, so the tab can idle.
//
// Desktop fine pointers only. Touch devices and users who ask for
// reduced motion keep the native cursor untouched.
// ─────────────────────────────────────────────────────────────────────────

type Pt = { x: number; y: number; age: number };
type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  r: number;
  warm: number; // 0 = deep chilli, 1 = pale gold
};
type Wave = { x: number; y: number; r: number; max: number; life: number; maxLife: number };

const TRAIL_MAX = 100;
const TRAIL_LIFE = 900; // ms a point stays alive
const SPARK_MAX = 200;
const RIBBON_WIDTH = 11; // px at the head
const MAX_DPR = 2;

// Ink ramp, tail → head. Saturated on purpose: the page is cream, so the
// stroke has to be bold to read at all.
const RAMP: { t: number; rgb: [number, number, number] }[] = [
  { t: 0, rgb: [232, 160, 30] }, // gold — the dry tail
  { t: 0.5, rgb: [217, 96, 18] }, // ember
  { t: 1, rgb: [193, 48, 12] }, // deep chilli — the wet head
];

const INTERACTIVE =
  'a, button, input, textarea, select, summary, label, [role="button"], [role="link"], [contenteditable]';

function rampAt(t: number): [number, number, number] {
  const v = t < 0 ? 0 : t > 1 ? 1 : t;
  for (let i = 1; i < RAMP.length; i++) {
    if (v <= RAMP[i].t) {
      const a = RAMP[i - 1];
      const b = RAMP[i];
      const span = b.t - a.t || 1;
      const k = (v - a.t) / span;
      return [
        a.rgb[0] + (b.rgb[0] - a.rgb[0]) * k,
        a.rgb[1] + (b.rgb[1] - a.rgb[1]) * k,
        a.rgb[2] + (b.rgb[2] - a.rgb[2]) * k,
      ];
    }
  }
  return RAMP[RAMP.length - 1].rgb;
}

export default function Cursor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const headRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const head = headRef.current;
    if (!canvas || !head) return;

    // Touch devices have no hover cursor — leave them alone entirely.
    if (!window.matchMedia("(pointer: fine)").matches) return;
    // Respect the OS accessibility setting.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let dpr = 1;
    let vw = 0;
    let vh = 0;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      vw = window.innerWidth;
      vh = window.innerHeight;
      const w = Math.max(1, Math.floor(vw * dpr));
      const h = Math.max(1, Math.floor(vh * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      // Resizing the canvas resets the transform — always re-apply it.
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    // ── state ────────────────────────────────────────────────────────────
    const target = { x: -999, y: -999 };
    const head2 = { x: -999, y: -999 };
    const lastPush = { x: -999, y: -999 };
    let primed = false;
    let hovering = false;
    let hoverState = false;

    const trail: Pt[] = [];
    const sparks: Spark[] = [];
    const waves: Wave[] = [];

    let raf = 0;
    let last = performance.now();
    let lastMoveAt = 0;

    // ── helpers ──────────────────────────────────────────────────────────
    const wake = () => {
      lastMoveAt = performance.now();
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const spawnSparks = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      count: number,
      spread: number
    ) => {
      for (let i = 0; i < count; i++) {
        if (sparks.length >= SPARK_MAX) break;
        const angle = Math.random() * Math.PI * 2;
        const speed = spread * (0.25 + Math.random() * 0.75);
        const life = 420 + Math.random() * 520;
        sparks.push({
          x: x + (Math.random() - 0.5) * 6,
          y: y + (Math.random() - 0.5) * 6,
          vx: Math.cos(angle) * speed + vx * 0.12,
          vy: Math.sin(angle) * speed + vy * 0.12 - 40,
          life,
          max: life,
          r: 0.7 + Math.random() * 1.7,
          warm: Math.random(),
        });
      }
    };

    // ── the ribbon ───────────────────────────────────────────────────────
    const drawRibbon = () => {
      const n = trail.length;
      if (n < 2) return;

      // Round caps + round joins so the stroke reads as one tapered brush
      // stroke instead of a stack of rectangles.
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // Two passes: a wide soft halo, then the solid ink on top.
      for (let pass = 0; pass < 2; pass++) {
        const halo = pass === 0;
        for (let i = 0; i < n - 1; i++) {
          const a = trail[i];
          const b = trail[i + 1];

          const ta = 1 - a.age / TRAIL_LIFE;
          const tb = 1 - b.age / TRAIL_LIFE;
          if (ta <= 0.01 && tb <= 0.01) continue;

          const t = (ta + tb) / 2;
          const width =
            RIBBON_WIDTH * Math.pow(Math.max(t, 0), 0.55) * (halo ? 2.9 : 1);
          if (width < 0.25) continue;

          const [r, g, bl] = rampAt(t);
          const alpha = Math.pow(t, 1.5) * (halo ? 0.13 : 0.9);

          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.lineWidth = width;
          ctx.strokeStyle = `rgba(${r | 0}, ${g | 0}, ${bl | 0}, ${alpha})`;
          ctx.stroke();
        }
      }
    };

    // ── the frame ────────────────────────────────────────────────────────
    const frame = (now: number) => {
      raf = 0;
      const dt = Math.min((now - last) / 1000, 1 / 20);
      last = now;

      // Head easing — frame-rate independent so it feels the same at 60/120Hz.
      // A ~20ms time constant: silky, but never lagging behind the pointer.
      const k = 1 - Math.exp(-dt / 0.02);
      const prevX = head2.x;
      const prevY = head2.y;
      head2.x += (target.x - head2.x) * k;
      head2.y += (target.y - head2.y) * k;
      const moved = Math.hypot(head2.x - prevX, head2.y - prevY);

      // Lay the trail down along the segment we just covered so the ribbon
      // stays continuous even on a fast flick.
      if (primed) {
        const dx = head2.x - lastPush.x;
        const dy = head2.y - lastPush.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 4) {
          const steps = Math.min(12, Math.ceil(dist / 5));
          for (let i = 1; i <= steps; i++) {
            trail.push({
              x: lastPush.x + (dx * i) / steps,
              y: lastPush.y + (dy * i) / steps,
              age: 0,
            });
          }
          while (trail.length > TRAIL_MAX) trail.shift();
          lastPush.x = head2.x;
          lastPush.y = head2.y;
        }
      }

      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].age += dt * 1000;
        if (trail[i].age > TRAIL_LIFE) trail.splice(i, 1);
      }

      // Sparks: shed them when the pointer is moving fast.
      if (primed && moved > 0.6) {
        const speed = moved / Math.max(dt, 0.001);
        if (speed > 130) {
          spawnSparks(
            head2.x,
            head2.y,
            (head2.x - prevX) / Math.max(dt, 0.001),
            (head2.y - prevY) / Math.max(dt, 0.001),
            Math.min(3, 1 + Math.floor(speed / 900)),
            46
          );
        }
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life -= dt * 1000;
        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        // Embers drift upward and slow down.
        s.vy -= 105 * dt;
        s.vx *= 0.985;
        s.vy *= 0.985;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
      }

      for (let i = waves.length - 1; i >= 0; i--) {
        waves[i].life -= dt * 1000;
        if (waves[i].life <= 0) waves.splice(i, 1);
      }

      // ── paint ──
      ctx.clearRect(0, 0, vw, vh);

      drawRibbon();

      for (const w of waves) {
        const p = 1 - w.life / w.maxLife;
        const radius = 5 + p * w.max;
        ctx.beginPath();
        ctx.arc(w.x, w.y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(199, 58, 16, ${(1 - p) * 0.5})`;
        ctx.lineWidth = 2.6 * (1 - p) + 0.5;
        ctx.stroke();
      }

      for (const s of sparks) {
        const a = s.life / s.max;
        const warm = s.warm;
        const r = Math.round(199 + warm * 40);
        const g = Math.round(90 + warm * 78);
        const b = Math.round(16 + warm * 60);
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * (0.35 + a * 0.65), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${a * 0.85})`;
        ctx.fill();
      }

      // Move the DOM head to the exact same point as the ribbon.
      head.style.transform = `translate3d(${head2.x}px, ${head2.y}px, 0)`;

      // Keep going while anything is still alive or still settling.
      const settling = primed && Math.hypot(target.x - head2.x, target.y - head2.y) > 0.12;
      if (trail.length || sparks.length || waves.length || settling) {
        raf = requestAnimationFrame(frame);
      } else if (now - lastMoveAt > 4000) {
        // Fully idle — park the loop so the browser can rest.
        primed = false;
      }
    };

    // ── input ────────────────────────────────────────────────────────────
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      target.x = e.clientX;
      target.y = e.clientY;
      if (!primed) {
        primed = true;
        head2.x = lastPush.x = e.clientX;
        head2.y = lastPush.y = e.clientY;
        head.dataset.ready = "1";
      }
      hovering = e.target instanceof Element && !!e.target.closest(INTERACTIVE);
      if (hovering !== hoverState) {
        hoverState = hovering;
        head.dataset.hover = hovering ? "1" : "0";
      }
      wake();
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const x = e.clientX;
      const y = e.clientY;
      waves.push({ x, y, r: 5, max: 92, life: 460, maxLife: 460 });
      spawnSparks(x, y, 0, 0, 18, 260);
      wake();
    };

    const onLeave = () => {
      primed = false;
      head.dataset.ready = "0";
      trail.length = 0;
      sparks.length = 0;
    };

    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else {
        wake();
      }
    };

    const onBlur = () => {
      onLeave();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    document.documentElement.addEventListener("pointerleave", onLeave);

    resize();
    // Only hide the native cursor once the effect is actually running.
    document.documentElement.classList.add("has-cursor");

    return () => {
      cancelAnimationFrame(raf);
      raf = 0;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.documentElement.classList.remove("has-cursor");
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="ember-cursor__canvas" aria-hidden="true" />
      <div ref={headRef} className="ember-cursor__head" data-ready="0" aria-hidden="true">
        <span className="ember-cursor__glow" />
        <span className="ember-cursor__ring" />
        <span className="ember-cursor__core" />
      </div>
    </>
  );
}
