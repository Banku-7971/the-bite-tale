import Link from "next/link";
import { ArrowRight, Flame, HeartHandshake, Leaf } from "lucide-react";

export const metadata = {
  title: "Our story — The Bite Tale",
  description: "Why The Bite Tale exists: honest Kolkata food from a Salt Lake cloud kitchen.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold">
        Our story
      </p>
      <h1 className="font-display mt-2 text-4xl font-black sm:text-5xl">
        Born in a Salt Lake kitchen, raised by Kolkata&apos;s hunger.
      </h1>
      <div className="mt-8 space-y-5 leading-relaxed text-sand/75">
        <p>
          The Bite Tale started with one handi of biryani and a stubborn
          belief: Kolkata deserves cloud-kitchen food that tastes like
          someone&apos;s thakuma supervised it. No frozen patties, no
          syrupy shortcuts — just dum, dhunuchi smoke and wok fire.
        </p>
        <p>
          We cook only after you order. Rice is aged, chicken is marinated
          overnight, and the aloo in our biryani gets the respect it
          deserves. If a dish can&apos;t survive a 30-minute delivery and
          still make you close your eyes on the first bite, it never makes
          the menu.
        </p>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {[
          { icon: Flame, t: "Cooked to order", d: "Nothing pre-fried, nothing reheated." },
          { icon: Leaf, t: "Honest sourcing", d: "Daily bazaar runs, local farms first." },
          { icon: HeartHandshake, t: "Para promise", d: "Late delivery? Next roll is free." },
        ].map((c) => (
          <div
            key={c.t}
            className="rounded-2xl border border-cream/10 bg-card p-5"
          >
            <c.icon className="h-5 w-5 text-gold" />
            <p className="font-display mt-3 font-semibold">{c.t}</p>
            <p className="mt-1 text-sm text-sand/60">{c.d}</p>
          </div>
        ))}
      </div>

      <Link
        href="/shop"
        className="mt-10 inline-flex items-center gap-2 rounded-full bg-gold px-8 py-3.5 font-bold text-[#221809] shadow-xl shadow-gold/25 transition hover:brightness-110"
      >
        Taste the story <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
      </Link>
    </div>
  );
}
