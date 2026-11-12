"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Bike,
  Flame,
  Star,
  Wallet,
} from "lucide-react";
import DishCard from "./DishCard";
import type { Category, MenuItem } from "@/lib/dishes";

function CountUp({ to }: { to: number }) {
  const [n, setN] = useState(to);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const start = performance.now();
    const dur = 1200;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / dur);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);

  return <>{n}</>;
}

export function Hero({ dishCount, catCount }: { dishCount: number; catCount: number }) {
  const wmRef = useRef<HTMLDivElement>(null);
  const orbRef = useRef<HTMLDivElement>(null);

  // Scroll-linked depth: the watermark drifts up + tilts, the orbit badge lags
  // behind the content — transform-only, rAF-throttled, no layout reads.
  useEffect(() => {
    const wm = wmRef.current;
    const orb = orbRef.current;
    if (!wm && !orb) return;
    let raf = 0;
    const apply = () => {
      raf = 0;
      const y = Math.min(800, window.scrollY);
      const p = y / 800;
      if (wm) wm.style.transform = `translateY(${(-120 * p).toFixed(1)}px) rotate(${(14 * p).toFixed(2)}deg)`;
      if (orb) orb.style.transform = `translateY(${(60 * p).toFixed(1)}px)`;
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  function follow(e: React.MouseEvent<HTMLElement>) {
    const el = document.getElementById("hero-glow");
    if (!el) return;
    const rect = e.currentTarget.getBoundingClientRect();
    el.style.transform = `translate(${e.clientX - rect.left - 250}px, ${e.clientY - rect.top - 250}px)`;
  }

  return (
    <section className="relative overflow-hidden" onMouseMove={follow}>
      <div className="animate-drift pointer-events-none absolute -left-32 top-10 h-96 w-96 rounded-full bg-gold/20 blur-[120px]" />
      <div className="pointer-events-none absolute -right-32 top-64 h-96 w-96 rounded-full bg-chili/20 blur-[120px]" />
      <div
        id="hero-glow"
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 h-[500px] w-[500px] rounded-full opacity-60 blur-[130px]"
        style={{ background: "radial-gradient(circle, rgba(233,163,25,0.22), transparent 65%)" }}
      />

      {/* orbiting badge — lags the scroll for depth */}
      <div
        ref={orbRef}
        aria-hidden="true"
        className="pointer-events-none absolute right-10 top-16 hidden xl:block will-change-transform"
      >
        <div className="animate-orbit relative grid h-44 w-44 place-items-center">
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
            <defs>
              <path id="bite-circle" d="M 50,50 m -38,0 a 38,38 0 1,1 76,0 a 38,38 0 1,1 -76,0" />
            </defs>
            <text className="fill-gold text-[8.2px] font-bold uppercase" style={{ letterSpacing: "0.24em" }}>
              <textPath href="#bite-circle">fresh · hot · kolkata · the bite tale ·</textPath>
            </text>
          </svg>
          <span className="grid h-16 w-16 place-items-center rounded-full bg-gold shadow-xl shadow-gold/30">
            <Flame className="h-7 w-7 text-[#221809]" strokeWidth={2.5} />
          </span>
        </div>
      </div>

      <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 sm:pt-24">
        {/* composed food stack — big sandwich behind, maggi bowl overlapping in front */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-4 top-[56%] hidden -translate-y-1/2 xl:block"
        >
          <div ref={wmRef} className="relative h-[28rem] w-[28rem] will-change-transform">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/hero-food-1.png"
              alt=""
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
              className="absolute right-0 top-0 h-80 w-80 drop-shadow-2xl drop-shadow-black/45"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/hero-food-2.png"
              alt=""
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
              className="absolute bottom-0 left-0 h-64 w-64 drop-shadow-2xl drop-shadow-black/45"
            />
          </div>
        </div>
        <div className="rise max-w-3xl">
          <p className="inline-flex items-center gap-3 rounded-full border border-gold/40 bg-white/70 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-gold shadow-sm backdrop-blur">
            <span className="h-px w-6 bg-gold/60" aria-hidden="true" />
            <Flame className="h-3.5 w-3.5" /> North Kolkata · Cooked fresh to order
            <span className="h-px w-6 bg-gold/60" aria-hidden="true" />
          </p>
          <h1 className="font-display mt-6 text-6xl font-black leading-[0.98] tracking-tight sm:text-8xl">
            <span className="block">
              <span className="reveal-word inline-block overflow-hidden -mb-[0.14em] pb-[0.14em] align-bottom mr-[0.22em]">
                <span className="reveal-inner inline-block" style={{ "--wi": 0 } as React.CSSProperties}>
                  Kolkata,
                </span>
              </span>
            </span>
            <span className="block">
              <span className="reveal-word inline-block overflow-hidden -mb-[0.14em] pb-[0.14em] align-bottom mr-[0.22em]">
                <span className="reveal-inner inline-block" style={{ "--wi": 1 } as React.CSSProperties}>
                  served
                </span>
              </span>
              <span className="reveal-word inline-block overflow-hidden -mb-[0.14em] pb-[0.14em] align-bottom mr-[0.22em]">
                <span
                  className="reveal-inner inline-block bg-gradient-to-r from-gold via-chili to-gold bg-clip-text italic text-transparent"
                  style={{ "--wi": 2 } as React.CSSProperties}
                >
                  steaming
                </span>
              </span>
              <span className="reveal-word inline-block overflow-hidden -mb-[0.14em] pb-[0.14em] align-bottom">
                <span
                  className="reveal-inner inline-block bg-gradient-to-r from-gold via-chili to-gold bg-clip-text italic text-transparent"
                  style={{ "--wi": 3 } as React.CSSProperties}
                >
                  hot.
                </span>
              </span>
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-sand/90">
            Protein bowls, grilled sandwiches, creamy pasta and
            Korean-spicy maggie — from our cloud kitchen to your door.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/shop"
              className="flex items-center gap-2 rounded-full bg-gold px-7 py-3.5 font-bold text-[#221809] shadow-xl shadow-gold/25 transition hover:-translate-y-0.5 hover:brightness-110"
            >
              Order now <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
            </Link>
            <Link
              href="/about"
              className="rounded-full border border-cream/20 px-7 py-3.5 font-semibold text-cream transition hover:-translate-y-0.5 hover:border-gold/60 hover:text-gold"
            >
              Our story
            </Link>
          </div>
          <div className="mt-6 flex flex-wrap gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-sand/90">
            {["COD · UPI", "Free delivery ₹499+", "Cooked to order"].map((t) => (
              <span key={t} className="rounded-full border border-cream/15 bg-white/60 px-3.5 py-1.5">
                {t}
              </span>
            ))}
          </div>

          <dl className="mt-12 grid max-w-lg grid-cols-3 divide-x divide-[#2b2118]/10">
            <Stat value={<><CountUp to={dishCount} />+</>} label="dishes on the menu" />
            <Stat value={<CountUp to={catCount} />} label="counters & cuisines" />
            <Stat value="COD · UPI" label="pay your way" />
          </dl>
        </div>
      </div>
    </section>
  );
}

function Stat({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div className="px-5 first:pl-0">
      <dt className="font-display text-3xl font-black text-[#221809]">{value}</dt>
      <dd className="mt-1 text-xs uppercase tracking-wider text-sand/85">{label}</dd>
    </div>
  );
}

export function Marquee({ items }: { items: string[] }) {
  const row = [...items, ...items];
  const prefersReduced = usePrefersReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);

  // Scroll-velocity inertia: the strip drifts on its own, but scroll fast and
  // it surges forward and leans (skew) like a reel, then settles back.
  // rAF-throttled and layout-read-free (width measured via ResizeObserver).
  useEffect(() => {
    if (prefersReduced) return;
    const el = trackRef.current;
    if (!el) return;
    let v = 0;
    let x = 0;
    let skew = 0;
    let last = performance.now();
    let half = el.scrollWidth / 2;
    const ro = new ResizeObserver(() => {
      half = el.scrollWidth / 2;
    });
    ro.observe(el);
    let prevY = window.scrollY;
    let prevT = performance.now();
    const onScroll = () => {
      const now = performance.now();
      const inst = ((window.scrollY - prevY) / Math.max(1, now - prevT)) * 1000;
      v = v * 0.8 + inst * 0.2;
      prevY = window.scrollY;
      prevT = now;
    };
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(50, now - last) / 1000;
      last = now;
      const extra = Math.max(-380, Math.min(380, v * 0.55));
      x -= (70 + extra) * dt;
      if (half > 0) x = ((x % half) + half) % half;
      const targetSkew = Math.max(-7, Math.min(7, v * 0.008));
      skew += (targetSkew - skew) * 0.12;
      el.style.transform = `translate3d(${x.toFixed(2)}px,0,0) skewX(${skew.toFixed(2)}deg)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [prefersReduced]);

  return (
    <div className="overflow-hidden border-y border-gold/25 bg-gradient-to-r from-golddeep/30 via-gold/15 to-golddeep/30 py-3.5">
      <div
        ref={trackRef}
        className={`flex w-max gap-8 whitespace-nowrap will-change-transform ${
          prefersReduced ? "animate-marquee" : ""
        }`}
      >
        {row.map((t, i) => (
          <span
            key={i}
            className="flex items-center gap-8 text-sm font-bold uppercase tracking-[0.2em] text-gold"
          >
            {t} <span className="text-chili">✦</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mm = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mm.matches);
    const on = () => setReduced(mm.matches);
    mm.addEventListener?.("change", on);
    return () => mm.removeEventListener?.("change", on);
  }, []);
  return reduced;
}

export function Bestsellers({ items }: { items: MenuItem[] }) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="rise flex items-end justify-between">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.22em] text-gold">
            <Star className="h-3.5 w-3.5 fill-gold" /> From the kitchen
          </p>
          <h2 className="font-display mt-2 text-3xl font-bold sm:text-4xl">
            House specials
          </h2>
        </div>
        <Link
          href="/shop"
          className="hidden items-center gap-1.5 rounded-full border border-cream/15 px-5 py-2.5 text-sm font-semibold transition hover:border-gold/60 hover:text-gold sm:flex"
        >
          Full menu <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item, i) => (
          <div
            key={item.id}
            className="rise"
            style={{ "--rise-delay": `${(i % 4) * 80}ms` } as React.CSSProperties}
          >
            <DishCard item={item} index={i} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function WhyUs() {
  const cards = [
    {
      icon: Flame,
      title: "Grill, wok & bowl",
      body: "Sandwiches pressed golden, pasta tossed to order, bowls built protein-first. No shortcuts, no packets reheated.",
    },
    {
      icon: Bike,
      title: "Built for delivery",
      body: "Sealed hot-box packs delivered fresh across central Kolkata — free within 2 km.",
    },
    {
      icon: Wallet,
      title: "Honest Kolkata pricing",
      body: "Full plates from ₹49. Student-friendly, family-approved, no delivery ambush.",
    },
  ];
  return (
    <section className="border-y border-cream/5 bg-coal/60">
      <div className="mx-auto grid max-w-6xl gap-5 px-4 py-16 sm:grid-cols-3 sm:px-6">
        {cards.map((c, i) => (
          <div
            key={c.title}
            className="rise premium-card p-6"
            style={{ "--rise-delay": `${i * 100}ms` } as React.CSSProperties}
          >
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-gold/15 text-gold">
              <c.icon className="h-5 w-5" />
            </span>
            <h3 className="font-display mt-4 text-xl font-semibold">
              {c.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-sand/85">
              {c.body}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function CategoriesStrip({ cats }: { cats: Category[] }) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="rise">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold">
          Craving something?
        </p>
        <h2 className="font-display mt-2 text-3xl font-bold sm:text-4xl">
          Pick your mood
        </h2>
      </div>
      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {cats.map((c, i) => (
          <div
            key={c.id}
            className="rise"
            style={{ "--rise-delay": `${i * 60}ms` } as React.CSSProperties}
          >
            <Link
              href={`/shop?cat=${c.slug}`}
              className="dish-art group flex h-32 items-end rounded-2xl border border-cream/10 p-3 transition hover:border-gold/50"
            >
              <span className="relative z-10 flex items-center gap-1.5 text-sm font-bold">
                {c.name}
                <ArrowRight className="h-3.5 w-3.5 text-gold transition group-hover:translate-x-1" />
              </span>
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}

export function CtaBanner() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
      <div className="rise relative overflow-hidden rounded-3xl border border-gold/30 bg-gradient-to-br from-golddeep/40 via-card to-chili/30 p-10 text-center sm:p-14">
        <BadgeCheck className="mx-auto h-8 w-8 text-gold" />
        <h2 className="font-display mx-auto mt-4 max-w-xl text-3xl font-black sm:text-4xl">
          Hungry now? Free delivery over ₹499
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm text-sand/90">
          Cash on delivery & UPI accepted. Hot box, sealed pack, zero
          spill — bhodrolok guarantee.
        </p>
        <Link
          href="/shop"
          className="mt-7 inline-flex items-center gap-2 rounded-full bg-gold px-8 py-3.5 font-bold text-[#221809] shadow-xl shadow-gold/25 transition hover:brightness-110"
        >
          Start your order <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
        </Link>
      </div>
    </section>
  );
}
