"use client";

import Image from "next/image";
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
import { categoryPhoto } from "@/lib/dish-art";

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
  const glowRef = useRef<HTMLDivElement>(null);
  const glowFrame = useRef(0);

  const follow = (e: React.MouseEvent<HTMLElement>) => {
    const el = glowRef.current;
    if (!el || glowFrame.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - 250;
    const y = e.clientY - rect.top - 250;
    glowFrame.current = requestAnimationFrame(() => {
      glowFrame.current = 0;
      el.style.transform = `translate(${x}px, ${y}px)`;
    });
  };

  useEffect(() => () => { if (glowFrame.current) cancelAnimationFrame(glowFrame.current); }, []);

  return (
    <section className="relative overflow-hidden" onMouseMove={follow}>
      {
}
      <div
        className="animate-drift pointer-events-none absolute -left-40 top-2 h-[26rem] w-[26rem] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(233,163,25,0.20) 0%, rgba(233,163,25,0.09) 34%, rgba(233,163,25,0.03) 58%, transparent 72%)",
        }}
      />
      <div
        className="pointer-events-none absolute -right-40 top-64 h-[26rem] w-[26rem] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(196,74,32,0.20) 0%, rgba(196,74,32,0.09) 34%, rgba(196,74,32,0.03) 58%, transparent 72%)",
        }}
      />
      <div
        id="hero-glow"
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 h-[500px] w-[500px] rounded-full opacity-60 will-change-transform"
        style={{
          background:
            "radial-gradient(circle, rgba(233,163,25,0.22) 0%, rgba(233,163,25,0.10) 32%, rgba(233,163,25,0.03) 55%, transparent 70%)",
        }}
      />

      <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 sm:pt-24">
        {
}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-4 top-[56%] hidden -translate-y-1/2 xl:block"
        >
          <div className="relative h-[30rem] w-[30rem] 2xl:h-[36rem] 2xl:w-[36rem] min-[1800px]:h-[40rem] min-[1800px]:w-[40rem]">
            <Image
              src="/hero-food-1.webp"
              alt=""
              width={720}
              height={720}
              preload
              fetchPriority="high"
              sizes="(min-width: 1800px) 512px, (min-width: 1536px) 448px, (min-width: 1024px) 384px, (min-width: 640px) 288px, 256px"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
              className="animate-float absolute right-0 top-0 h-[24rem] w-[24rem] 2xl:h-[28rem] 2xl:w-[28rem] min-[1800px]:h-[32rem] min-[1800px]:w-[32rem] drop-shadow-2xl drop-shadow-black/45"
            />
            <Image
              src="/hero-food-2.webp"
              alt=""
              width={720}
              height={720}
              loading="lazy"
              sizes="(min-width: 1800px) 384px, (min-width: 1536px) 352px, (min-width: 1024px) 320px, (min-width: 640px) 224px, 208px"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
              className="animate-float-late absolute bottom-0 left-0 h-[20rem] w-[20rem] 2xl:h-[22rem] 2xl:w-[22rem] min-[1800px]:h-96 min-[1800px]:w-96 drop-shadow-2xl drop-shadow-black/45"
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
          <p className="mt-6 max-w-xl text-lg font-medium leading-relaxed text-sand">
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
          <div className="mt-6 flex flex-wrap gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-sand">
            {["COD · UPI", "Free delivery ₹499+", "Cooked to order"].map((t) => (
              <span key={t} className="rounded-full border border-cream/15 bg-white/60 px-3.5 py-1.5">
                {t}
              </span>
            ))}
          </div>

          {
}
          <div aria-hidden="true" className="mt-6 flex justify-center lg:justify-end xl:hidden">
            <div className="relative h-[22rem] w-[20rem] sm:h-[24rem] sm:w-[22rem] lg:h-[26rem] lg:w-[24rem]">
              <Image
                src="/hero-food-1.webp"
                alt=""
                width={720}
                height={720}
                fetchPriority="high"
                sizes="(min-width: 1800px) 512px, (min-width: 1536px) 448px, (min-width: 1024px) 384px, (min-width: 640px) 288px, 256px"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
                className="animate-float absolute right-0 top-0 h-[16rem] w-[16rem] drop-shadow-[0_20px_30px_rgba(52,34,14,0.28)] sm:h-[18rem] sm:w-[18rem] lg:h-[20rem] lg:w-[20rem]"
              />
              <Image
                src="/hero-food-2.webp"
                alt=""
                width={720}
                height={720}
                loading="lazy"
                sizes="(min-width: 1800px) 384px, (min-width: 1536px) 352px, (min-width: 1024px) 320px, (min-width: 640px) 224px, 208px"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
                className="animate-float-late absolute bottom-0 left-0 h-[13rem] w-[13rem] drop-shadow-[0_20px_30px_rgba(52,34,14,0.28)] sm:h-[14rem] sm:w-[14rem] lg:h-[16rem] lg:w-[16rem]"
              />
            </div>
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
      <dd className="mt-1 text-xs uppercase tracking-wider text-sand">{label}</dd>
    </div>
  );
}

export function Marquee({ items }: { items: string[] }) {
  const row = [...items, ...items];
  const prefersReduced = usePrefersReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);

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
    let inView = true;
    const tick = (now: number) => {
      if (!inView) {
        raf = 0;
        return;
      }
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
    // Only run the rAF loop while the strip is actually on screen — otherwise
    // it burns a frame callback (and battery) for the whole visit.
    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView && !raf) {
          last = performance.now();
          raf = requestAnimationFrame(tick);
        }
      },
      { rootMargin: "200px" }
    );
    io.observe(el);
    raf = requestAnimationFrame(tick);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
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
      <div className="rise mt-10 flex justify-center">
        <Link
          href="/shop"
          className="group inline-flex items-center gap-2 rounded-full bg-gold px-8 py-3.5 font-bold text-[#221809] shadow-lg shadow-gold/25 transition hover:-translate-y-0.5 hover:brightness-110"
        >
          View more items
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
        </Link>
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
            <p className="mt-2 text-sm font-medium leading-relaxed text-sand">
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
              {categoryPhoto(c) && (
                <Image
                  src={categoryPhoto(c)!}
                  alt={c.name}
                  fill
                  sizes="(max-width: 640px) 50vw, 16vw"
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-night/85 via-night/25 to-transparent" />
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
        <p className="mx-auto mt-3 max-w-md text-sm text-sand">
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
