"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";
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

// Shared section entrance: rise + "focus in" (blur â†’ sharp). The blur is what
// makes it read premium â€” content eases into focus like a camera pull.
const fadeUp = {
  initial: { opacity: 0, y: 28, filter: "blur(10px)" },
  whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.6 },
} as const;

// Animated number for the hero stats. SSR renders the true value (crawlers and
// no-JS see the right number); real browsers count up from zero on mount.
function CountUp({ to }: { to: number }) {
  const reduced = useReducedMotion();
  const [n, setN] = useState(to);

  useEffect(() => {
    if (reduced) return;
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
  }, [to, reduced]);

  return <>{n}</>;
}

// One headline word inside an overflow mask â€” slides up like a title card.
function RevealWord({
  text,
  i,
  grad,
  last,
}: {
  text: string;
  i: number;
  grad?: boolean;
  last?: boolean;
}) {
  const reduced = useReducedMotion();
  return (
    <span
      className={`inline-block overflow-hidden -mb-[0.14em] pb-[0.14em] align-bottom ${
        last ? "" : "mr-[0.22em]"
      }`}
    >
      <motion.span
        className={`inline-block ${
          grad
            ? "bg-gradient-to-r from-gold via-chili to-gold bg-clip-text italic text-transparent"
            : ""
        }`}
        initial={reduced ? { y: 0 } : { y: "112%" }}
        animate={{ y: 0 }}
        transition={{
          duration: 0.85,
          delay: 0.15 + i * 0.09,
          ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
        }}
      >
        {text}
      </motion.span>
    </span>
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

export function Hero({ dishCount, catCount }: { dishCount: number; catCount: number }) {
  const glowRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll();
  // scroll-linked depth: the watermark drifts up + tilts, the orbit badge lags
  // behind the content â€” cheap parallax, transform-only.
  const wmY = useTransform(scrollY, [0, 800], [0, -120]);
  const wmRotate = useTransform(scrollY, [0, 800], [0, 14]);
  const orbY = useTransform(scrollY, [0, 800], [0, 60]);

  function follow(e: React.MouseEvent<HTMLElement>) {
    const el = glowRef.current;
    if (!el) return;
    const rect = e.currentTarget.getBoundingClientRect();
    el.style.transform = `translate(${e.clientX - rect.left - 250}px, ${e.clientY - rect.top - 250}px)`;
  }

  return (
    <section className="relative overflow-hidden" onMouseMove={follow}>
      <div className="animate-drift pointer-events-none absolute -left-32 top-10 h-96 w-96 rounded-full bg-gold/20 blur-[120px]" />
      <div className="pointer-events-none absolute -right-32 top-64 h-96 w-96 rounded-full bg-chili/20 blur-[120px]" />
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 h-[500px] w-[500px] rounded-full opacity-60 blur-[130px]"
        style={{ background: "radial-gradient(circle, rgba(233,163,25,0.22), transparent 65%)" }}
      />

      {/* orbiting badge â€” lags the scroll for depth */}
      <motion.div
        aria-hidden="true"
        style={{ y: orbY }}
        className="pointer-events-none absolute right-10 top-16 hidden xl:block"
      >
        <div className="animate-orbit relative grid h-44 w-44 place-items-center">
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
            <defs>
              <path id="bite-circle" d="M 50,50 m -38,0 a 38,38 0 1,1 76,0 a 38,38 0 1,1 -76,0" />
            </defs>
            <text className="fill-gold text-[8.2px] font-bold uppercase" style={{ letterSpacing: "0.24em" }}>
              <textPath href="#bite-circle">fresh Â· hot Â· kolkata Â· the bite tale Â·</textPath>
            </text>
          </svg>
          <span className="grid h-16 w-16 place-items-center rounded-full bg-gold shadow-xl shadow-gold/30">
            <Flame className="h-7 w-7 text-[#221809]" strokeWidth={2.5} />
          </span>
        </div>
      </motion.div>

      <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 sm:pt-24">
        {/* watermark logo â€” slow drift + tilt on scroll */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 top-1/2 hidden -translate-y-1/2 opacity-[0.07] lg:block"
        >
          <motion.div style={{ y: wmY, rotate: wmRotate }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.jpg" alt="" className="h-[26rem] w-[26rem] rounded-full object-cover" />
          </motion.div>
        </div>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl"
        >
          <p className="inline-flex items-center gap-3 rounded-full border border-gold/40 bg-white/70 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-gold shadow-sm backdrop-blur">
            <span className="h-px w-6 bg-gold/60" aria-hidden="true" />
            <Flame className="h-3.5 w-3.5" /> North Kolkata Â· Cooked fresh to order
            <span className="h-px w-6 bg-gold/60" aria-hidden="true" />
          </p>
          <h1 className="font-display mt-6 text-6xl font-black leading-[0.98] tracking-tight sm:text-8xl">
            <span className="block">
              <RevealWord text="Kolkata," i={0} />
            </span>
            <span className="block">
              <RevealWord text="served" i={1} />
              <RevealWord text="steaming" i={2} grad />
              <RevealWord text="hot." i={3} grad last />
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-sand/90">
            Protein bowls, grilled sandwiches, creamy pasta and
            Korean-spicy maggie â€” from our cloud kitchen to your door.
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
            {["COD Â· UPI", "Free delivery â‚¹499+", "Cooked to order"].map((t) => (
              <span key={t} className="rounded-full border border-cream/15 bg-white/60 px-3.5 py-1.5">
                {t}
              </span>
            ))}
          </div>

          <dl className="mt-12 grid max-w-lg grid-cols-3 divide-x divide-[#2b2118]/10">
            <Stat value={<><CountUp to={dishCount} />+</>} label="dishes on the menu" />
            <Stat value={<CountUp to={catCount} />} label="counters & cuisines" />
            <Stat value="COD Â· UPI" label="pay your way" />
          </dl>
        </motion.div>
      </div>
    </section>
  );
}

export function Marquee({ items }: { items: string[] }) {
  const row = [...items, ...items];
  const prefersReduced = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });

  // Scroll-velocity inertia: the strip drifts on its own, but scroll fast and
  // it surges forward and leans (skew) like a reel, then settles back.
  useEffect(() => {
    if (prefersReduced) return;
    const el = trackRef.current;
    if (!el) return;
    let v = 0;
    const unsub = velocity.on("change", (val) => (v = val));
    let x = 0;
    let skew = 0;
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(50, now - last) / 1000;
      last = now;
      const extra = Math.max(-380, Math.min(380, v * 0.55));
      x -= (70 + extra) * dt;
      const half = el.scrollWidth / 2;
      if (half > 0) x = ((x % half) + half) % half;
      const targetSkew = Math.max(-7, Math.min(7, v * 0.008));
      skew += (targetSkew - skew) * 0.12;
      el.style.transform = `translate3d(${x.toFixed(2)}px,0,0) skewX(${skew.toFixed(2)}deg)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      unsub();
    };
  }, [prefersReduced, velocity]);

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
            {t} <span className="text-chili">âœ¦</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function Bestsellers({ items }: { items: MenuItem[] }) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <motion.div {...fadeUp} className="flex items-end justify-between">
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
      </motion.div>
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item, i) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.5, delay: (i % 4) * 0.08 }}
          >
            <DishCard item={item} index={i} />
          </motion.div>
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
      body: "Sealed hot-box packs delivered fresh across central Kolkata â€” free within 2 km.",
    },
    {
      icon: Wallet,
      title: "Honest Kolkata pricing",
      body: "Full plates from â‚¹49. Student-friendly, family-approved, no delivery ambush.",
    },
  ];
  return (
    <section className="border-y border-cream/5 bg-coal/60">
      <div className="mx-auto grid max-w-6xl gap-5 px-4 py-16 sm:grid-cols-3 sm:px-6">
        {cards.map((c, i) => (
          <motion.div
            key={c.title}
            {...fadeUp}
            transition={{ duration: 0.5, delay: i * 0.1 }}
            className="premium-card p-6"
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
          </motion.div>
        ))}
      </div>
    </section>
  );
}

export function CategoriesStrip({ cats }: { cats: Category[] }) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <motion.div {...fadeUp}>
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold">
          Craving something?
        </p>
        <h2 className="font-display mt-2 text-3xl font-bold sm:text-4xl">
          Pick your mood
        </h2>
      </motion.div>
      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {cats.map((c, i) => (
          <motion.div
            key={c.id}
            initial={{ opacity: 0, scale: 0.94 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: i * 0.06 }}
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
          </motion.div>
        ))}
      </div>
    </section>
  );
}

export function CtaBanner() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
      <motion.div
        {...fadeUp}
        className="relative overflow-hidden rounded-3xl border border-gold/30 bg-gradient-to-br from-golddeep/40 via-card to-chili/30 p-10 text-center sm:p-14"
      >
        <BadgeCheck className="mx-auto h-8 w-8 text-gold" />
        <h2 className="font-display mx-auto mt-4 max-w-xl text-3xl font-black sm:text-4xl">
          Hungry now? Free delivery over â‚¹499
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm text-sand/90">
          Cash on delivery & UPI accepted. Hot box, sealed pack, zero
          spill â€” bhodrolok guarantee.
        </p>
        <Link
          href="/shop"
          className="mt-7 inline-flex items-center gap-2 rounded-full bg-gold px-8 py-3.5 font-bold text-[#221809] shadow-xl shadow-gold/25 transition hover:brightness-110"
        >
          Start your order <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
        </Link>
      </motion.div>
    </section>
  );
}
