import Link from "next/link";
import { ArrowRight, Flame, HeartHandshake, Leaf } from "lucide-react";
import { canonical } from "@/lib/site";

export const metadata = {
  title: "Our story — The Bite Tale",
  description: "Why The Bite Tale exists: honest Kolkata food from a Haritaki Bagan cloud kitchen.",
  alternates: { canonical: canonical("/about") },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold">
        Our story
      </p>
      <h1 className="font-display mt-2 text-4xl font-black sm:text-5xl">
        Born in a Haritaki Bagan kitchen, raised by Kolkata&apos;s hunger.
      </h1>
      <div className="mt-8 space-y-5 leading-relaxed text-sand/90">
        <p>
          The Bite Tale started with one loaded bowl and a stubborn belief:
          Kolkata deserves cloud-kitchen food that tastes like someone&apos;s
          thakuma supervised it. No frozen patties, no syrupy shortcuts —
          fresh bazaar veg, real chicken, a griddle that never cools and a
          wok that never lies.
        </p>
        <p>
          We cook only after you order. Bowls are built protein-first,
          sandwiches are pressed golden on demand, and the Korean garlic
          maggie gets the respect it deserves. If a dish can&apos;t survive
          a 30-minute delivery and still make you close your eyes on the
          first bite, it never makes the menu.
        </p>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {[
          { icon: Flame, t: "Cooked to order", d: "Nothing pre-fried, nothing reheated." },
          { icon: Leaf, t: "Honest sourcing", d: "Daily bazaar runs, local farms first." },
          { icon: HeartHandshake, t: "Para promise", d: "Late delivery? Next maggie is free." },
        ].map((c) => (
          <div
            key={c.t}
            className="premium-card p-5"
          >
            <c.icon className="h-5 w-5 text-gold" />
            <p className="font-display mt-3 font-semibold">{c.t}</p>
            <p className="mt-1 text-sm text-sand/85">{c.d}</p>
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
