import Link from "next/link";
import { ArrowRight, Clock, Flame, MapPin } from "lucide-react";
import DishCard from "./DishCard";
import type { MenuItem } from "@/lib/dishes";

export type Faq = { q: string; a: string };

// Shared shell for the keyword landing pages. Every page supplies its own
// keyword-tuned headline, copy and FAQ set; this handles layout, dish grid,
// FAQ markup (with FAQPage schema injected by each page) and internal links.
export default function SeoLandingPage({
  eyebrow,
  h1,
  intro,
  faqs,
  items,
  whatsNewText,
}: {
  eyebrow: string;
  h1: React.ReactNode;
  intro: string;
  faqs: Faq[];
  items: MenuItem[];
  whatsNewText?: React.ReactNode;
}) {
  const available = items.filter((i) => i.is_available !== false);

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.22em] text-gold">
        <MapPin className="h-3.5 w-3.5" /> {eyebrow}
      </p>
      <h1 className="font-display mt-2 text-4xl font-black leading-tight sm:text-5xl">
        {h1}
      </h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-sand/90">{intro}</p>

      <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-sand/85">
        <span className="rounded-full border border-cream/15 bg-white/60 px-3 py-1">Cooked to order</span>
        <span className="rounded-full border border-cream/15 bg-white/60 px-3 py-1">Free over ₹499</span>
        <span className="rounded-full border border-cream/15 bg-white/60 px-3 py-1">COD · UPI</span>
        <span className="rounded-full border border-cream/15 bg-white/60 px-3 py-1">Hot-box packed</span>
      </div>

      <h2 className="font-display mt-10 text-2xl font-bold">
        On the menu tonight
      </h2>
      {available.length === 0 ? (
        <p className="mt-4 text-sm text-sand/85">
          This counter is between batches — full menu{" "}
          <Link href="/shop" className="font-bold text-gold underline">
            here
          </Link>
          .
        </p>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {available.map((item, i) => (
            <DishCard key={item.id} item={item} index={i} />
          ))}
        </div>
      )}

      {/* Answer-style FAQ — targets "what/how" searches, eligible for rich results */}
      <h2 className="font-display mt-14 text-2xl font-bold">
        Frequently asked questions
      </h2>
      <dl className="mt-5 space-y-4">
        {faqs.map((f) => (
          <div key={f.q} className="premium-card p-5">
            <dt className="font-bold text-[#221809]">{f.q}</dt>
            <dd className="mt-2 text-sm leading-relaxed text-sand/90">{f.a}</dd>
          </div>
        ))}
      </dl>

      {whatsNewText && (
        <div className="mt-10 rounded-2xl border border-gold/25 bg-gold/5 p-5">
          <p className="flex items-center gap-2 text-sm font-bold text-gold">
            <Flame className="h-4 w-4" /> From the kitchen
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-sand/90">{whatsNewText}</p>
        </div>
      )}

      <div className="mt-12 flex flex-wrap gap-3">
        <Link
          href="/shop"
          className="flex items-center gap-1.5 rounded-full bg-gold px-6 py-3 text-sm font-bold text-[#221809] shadow-lg shadow-gold/25 transition hover:brightness-110"
        >
          Full menu <ArrowRight className="h-4 w-4" strokeWidth={3} />
        </Link>
        <Link
          href="/late-night-food-kolkata"
          className="flex items-center gap-1.5 rounded-full border border-cream/20 px-6 py-3 text-sm font-bold transition hover:border-gold/60 hover:text-gold"
        >
          <Clock className="h-4 w-4" /> Late-night ordering
        </Link>
      </div>
    </div>
  );
}
