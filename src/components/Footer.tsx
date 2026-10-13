import Link from "next/link";
import { Clock, Flame, MapPin, Phone } from "lucide-react";

export default function Footer({ year }: { year: number }) {
  return (
    <footer className="border-t border-white/10 bg-coal">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:grid-cols-3 sm:px-6">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-gold to-chili">
              <Flame className="h-5 w-5 text-night" strokeWidth={2.5} />
            </span>
            <span className="font-display text-lg font-semibold">
              The Bite Tale
            </span>
          </div>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-sand/70">
            Kolkata&apos;s late-night cloud kitchen. Biryani, rolls and
            wok-tossed Chinese — cooked fresh in our Salt Lake kitchen, at
            your door in ~35 mins.
          </p>
        </div>
        <div className="text-sm">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-sand/50">
            Visit / Call
          </p>
          <ul className="mt-4 space-y-3 text-sand/80">
            <li className="flex gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              Sector V, Salt Lake, Kolkata 700091
            </li>
            <li className="flex gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              Open daily · 11 AM – 11 PM
            </li>
            <li className="flex gap-2.5">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              +91 98765 43210
            </li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-sand/50">
            Explore
          </p>
          <ul className="mt-4 space-y-2.5 text-sand/80">
            <li>
              <Link href="/shop" className="transition hover:text-gold">
                Full menu
              </Link>
            </li>
            <li>
              <Link href="/checkout" className="transition hover:text-gold">
                Checkout
              </Link>
            </li>
            <li>
              <Link href="/about" className="transition hover:text-gold">
                Our story
              </Link>
            </li>
            <li>
              <Link href="/terms" className="transition hover:text-gold">
                Terms of Service
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="transition hover:text-gold">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link href="/refunds" className="transition hover:text-gold">
                Refunds &amp; Cancellations
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/5 px-4 py-5 text-center text-xs leading-relaxed text-sand/40">
        © {year} The Bite Tale · Made with fire in Kolkata
        <br />
        Prices inclusive of GST · FSSAI Lic. No.: [ADD YOUR NUMBER]
      </div>
    </footer>
  );
}
