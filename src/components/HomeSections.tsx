"use client";

import Link from "next/link";
import { useRef } from "react";
import { motion } from "framer-motion";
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

const fadeUp = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.6 },
} as const;

export function Hero({ dishCount, catCount }: { dishCount: number; catCount: number }) {
  const glowRef = useRef<HTMLDivElement>(null);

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

      {/* orbiting badge */}
      <div aria-hidden="true" className="pointer-events-none absolute right-10 top-16 hidden xl:block">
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
        {/* watermark logo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 top-1/2 hidden -translate-y-1/2 opacity-[0.07] lg:block"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.jpg" alt="" className="h-[26rem] w-[26rem] rounded-full object-cover" />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-3xl"
        >
          <p className="inline-flex items-center gap-3 rounded-full border border-gold/40 bg-white/70 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-gold shadow-sm backdrop-blur">
            <span className="h-px w-6 bg-gold/60" aria-hidden="true" />
            <Flame className="h-3.5 w-3.5" /> North Kolkata · Cooked fresh to order
            <span className="h-px w-6 bg-gold/60" aria-hidden="true" />
          </p>
          <h1 className="font-display mt-6 text-6xl font-black leading-[0.98] tracking-tight sm:text-8xl">
            Kolkata,
            <br />
            served{" "}
            <span className="bg-gradient-to-r from-gold via-chili to-gold bg-clip-text italic text-transparent">
              steaming hot.
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-sand/75">
            Park Street-style rolls, wok-tossed Chinese, smoky kebabs and
            sondesh desserts — from our cloud kitchen to your door.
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
          <div className="mt-6 flex flex-wrap gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-sand/55">
            {["COD · UPI", "~35 min", "Cooked to order"].map((t) => (
              <span key={t} className="rounded-full border border-cream/15 bg-white/60 px-3.5 py-1.5">
                {t}
              </span>
            ))}
          </div>

          <dl className="mt-12 grid max-w-lg grid-cols-3 divide-x divide-[#2b2118]/10">
            {[
              [`${dishCount}+`, "dishes on the menu"],
              [`${catCount}`, "counters & cuisines"],
              ["COD · UPI", "pay your way"],
            ].map(([v, l]) => (
              <div key={l} className="px-5 first:pl-0">
                <dt className="font-display text-3xl font-black text-[#221809]">
                  {v}
                </dt>
                <dd className="mt-1 text-xs uppercase tracking-wider text-sand/60">
                  {l}
                </dd>
              </div>
            ))}
          </dl>
        </motion.div>
      </div>
    </section>
  );
}

export function Marquee({ items }: { items: string[] }) {
  const row = [...items, ...items];
  return (
    <div className="overflow-hidden border-y border-gold/25 bg-gradient-to-r from-golddeep/30 via-gold/15 to-golddeep/30 py-3.5">
      <div className="animate-marquee flex w-max gap-8 whitespace-nowrap">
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
      title: "Coal fire & wok hei",
      body: "Tikkas over real coals, noodles tossed on high flame. No shortcuts, no frozen patties.",
    },
    {
      icon: Bike,
      title: "Built for delivery",
      body: "Sealed hot-box packs, usually at your door in about 35 minutes across central Kolkata.",
    },
    {
      icon: Wallet,
      title: "Honest Kolkata pricing",
      body: "Full plates from ₹79. Student-friendly, family-approved, no delivery ambush.",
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
            <p className="mt-2 text-sm leading-relaxed text-sand/65">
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
          Hungry now? Free delivery over ₹499
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm text-sand/70">
          Cash on delivery & UPI accepted. Hot box, sealed pack, zero
          spill — bhodrolok guarantee.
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
