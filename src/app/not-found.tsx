import type { Metadata } from "next";
import Link from "next/link";
import { Home, UtensilsCrossed } from "lucide-react";

export const metadata: Metadata = {
  title: "Page Not Found",
  description: "This page went cold â€” it never made it to the table.",
};

// Little worried plate mascot, drawn inline so this page stays self-contained.
// (Root not-found renders outside the (site) layout â€” no cart, no navbar.)
function LostPlate({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 200 200"
      className={`animate-plate-bob shrink-0 ${className}`}
      role="img"
      aria-label="A sad empty plate that never got its food"
    >
      {/* steam wisps â€” the food got away */}
      <g stroke="var(--color-sand)" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.5">
        <path d="M78 44c-5-7 5-11 0-18">
          <animate attributeName="opacity" values="0.15;0.6;0.15" dur="2.6s" repeatCount="indefinite" />
        </path>
        <path d="M100 38c-5-8 5-12 0-20">
          <animate attributeName="opacity" values="0.6;0.15;0.6" dur="2.6s" repeatCount="indefinite" />
        </path>
        <path d="M122 44c-5-7 5-11 0-18">
          <animate attributeName="opacity" values="0.15;0.6;0.15" dur="2.6s" repeatCount="indefinite" />
        </path>
      </g>

      {/* plate rim + face */}
      <ellipse cx="100" cy="122" rx="70" ry="58" fill="var(--color-coal)" stroke="var(--color-cream)" strokeWidth="4" />
      <ellipse cx="100" cy="120" rx="52" ry="42" fill="none" stroke="var(--color-sand)" strokeWidth="2" opacity="0.4" />

      {/* worried eyes */}
      <g fill="var(--color-cream)">
        <circle cx="82" cy="112" r="6.5" />
        <circle cx="118" cy="112" r="6.5" />
      </g>
      <g fill="var(--color-coal)">
        <circle cx="84" cy="110" r="2.2" />
        <circle cx="120" cy="110" r="2.2" />
      </g>

      {/* blush */}
      <ellipse cx="70" cy="128" rx="7" ry="4" fill="var(--color-chili)" opacity="0.28" />
      <ellipse cx="130" cy="128" rx="7" ry="4" fill="var(--color-chili)" opacity="0.28" />

      {/* wobbly worried mouth */}
      <path
        d="M86 136c4-5 8 5 12 0s8 5 12 0"
        fill="none"
        stroke="var(--color-cream)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />

      {/* single sweat drop */}
      <path d="M136 100c0 0-5 6-5 9a5 5 0 0 0 10 0c0-3-5-9-5-9z" fill="var(--color-gold)" opacity="0.8" />

      {/* fork & knife, dropped */}
      <g stroke="var(--color-cream)" strokeWidth="3.5" strokeLinecap="round" fill="none" opacity="0.75">
        <path d="M30 150l14-8" />
        <path d="M170 150l-14-8" />
      </g>
    </svg>
  );
}

export default function NotFound() {
  return (
    <main className="relative flex flex-1 items-center justify-center overflow-hidden px-5 py-12">
      {/* soft gold glow behind the hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/15 blur-[130px]"
      />

      <div className="relative w-full max-w-2xl text-center">
        {/* 4 ðŸ½ï¸ 4 â€” the plate is the zero */}
        <div className="flex items-center justify-center gap-2 sm:gap-4">
          <span
            aria-hidden="true"
            className="font-display select-none text-[clamp(7rem,28vw,18rem)] font-black italic leading-[0.8] tracking-tighter text-cream"
          >
            4
          </span>
          <LostPlate className="h-[clamp(6rem,24vw,15rem)] w-[clamp(6rem,24vw,15rem)]" />
          <span
            aria-hidden="true"
            className="font-display select-none text-[clamp(7rem,28vw,18rem)] font-black italic leading-[0.8] tracking-tighter text-cream"
          >
            4
          </span>
        </div>
        <span className="sr-only">Error 404 â€” page not found</span>

        <p className="mt-4 font-display text-[11px] font-bold uppercase tracking-[0.28em] text-gold">
          Gone cold
        </p>

        <h1 className="font-display mt-3 text-4xl font-black leading-[0.95] tracking-tight text-cream sm:text-5xl">
          This plate came back
          <span className="block bg-gradient-to-r from-gold via-chili to-gold bg-clip-text italic text-transparent">
            empty.
          </span>
        </h1>

        <p className="mx-auto mt-5 max-w-sm text-base leading-relaxed text-sand/90">
          The page you ordered never made it to the table. Maybe it got eaten â€”
          or maybe the URL has a typo. Let&rsquo;s get you something hot instead.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2 rounded-full bg-gold px-6 py-3 text-sm font-bold text-[#221809] shadow-lg shadow-gold/25 transition hover:-translate-y-0.5 hover:brightness-110"
          >
            <Home className="h-4 w-4" strokeWidth={2.5} /> Back to home
          </Link>
          <Link
            href="/shop"
            className="flex items-center gap-2 rounded-full border border-cream/20 px-6 py-3 text-sm font-semibold text-cream transition hover:-translate-y-0.5 hover:border-gold/60 hover:text-gold"
          >
            <UtensilsCrossed className="h-4 w-4" strokeWidth={2.5} /> Browse the menu
          </Link>
        </div>
      </div>
    </main>
  );
}
