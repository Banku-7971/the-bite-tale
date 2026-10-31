"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Clock, MapPin, Phone } from "lucide-react";
import { DEFAULT_SETTINGS } from "@/lib/settings-shared";

type FooterSettings = {
  phone: string;
  phones: { label: string; number: string }[];
  address: string;
  hours: string;
  fssai: string;
};

export default function Footer() {
  const [settings, setSettings] = useState<FooterSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((s) => setSettings(s))
      .catch(() => setSettings(DEFAULT_SETTINGS));
  }, []);

  // Every row from the admin repeater. Row 1 keeps the old "Call us"
  // treatment, the rest join as labelled secondary numbers.
  const rows =
    Array.isArray(settings.phones) && settings.phones.length
      ? settings.phones
      : settings.phone
        ? [{ label: "", number: settings.phone }]
        : [];
  const [primaryRow, ...otherRows] = rows;
  const tel = (primaryRow?.number ?? settings.phone).replace(/[^\d+]/g, "");
  const mapsQuery = encodeURIComponent(`${settings.address}, Kolkata`);

  return (
    <footer className="bg-[#241a10] text-[#cfc2ad]">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:grid-cols-3 sm:px-6">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full ring-2 ring-gold/60">
              <Image src="/logo.jpg" alt="The Bite Tale logo" fill sizes="36px" className="object-cover" />
            </span>
            <span className="font-display text-lg font-semibold text-[#faf3e6]">
              The Bite Tale
            </span>
          </div>
          <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.24em] text-gold">
            Every bite has a story
          </p>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#a89880]">
            Kolkata&apos;s cloud kitchen for bowls, sandwiches, pasta and
            maggie — cooked fresh in Haritaki Bagan, delivered hot.
          </p>
        </div>
        <div className="text-sm">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#a89880]">
            Visit / Call
          </p>
          <ul className="mt-4 space-y-3 text-[#cfc2ad]">
            <li className="flex gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="transition hover:text-gold"
              >
                {settings.address}
              </a>
            </li>
            <li className="flex gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
              {settings.hours}
            </li>
            {primaryRow && (
              <li className="flex gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <a
                  href={`tel:${tel}`}
                  className="transition hover:text-gold"
                  aria-label={`Call our kitchen — ${primaryRow.number}`}
                >
                  {primaryRow.number}
                </a>
              </li>
            )}
            {otherRows.map((row, i) => {
              const d = row.number.replace(/[^\d+]/g, "");
              return (
                <li key={`${row.number}-${i}`} className="flex gap-2.5 pl-6">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-gold/50" />
                  <a
                    href={`tel:${d}`}
                    className="transition hover:text-gold"
                    aria-label={`Call ${row.label || row.number}`}
                  >
                    {row.label ? <span className="text-[#cfc2ad]/70">{row.label} · </span> : null}
                    {row.number}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="text-sm">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#a89880]">
            Explore
          </p>
          <ul className="mt-4 space-y-2.5 text-[#cfc2ad]">
            <li>
              <Link href="/shop" className="transition hover:text-gold">
                Full menu
              </Link>
            </li>
            <li>
              <Link href="/sandwich-kolkata" className="transition hover:text-gold">
                Sandwich delivery Kolkata
              </Link>
            </li>
            <li>
              <Link href="/korean-maggie-kolkata" className="transition hover:text-gold">
                Korean maggie Kolkata
              </Link>
            </li>
            <li>
              <Link href="/pasta-kolkata" className="transition hover:text-gold">
                Pasta delivery Kolkata
              </Link>
            </li>
            <li>
              <Link href="/bowls-kolkata" className="transition hover:text-gold">
                Protein bowls Kolkata
              </Link>
            </li>
            <li>
              <Link href="/late-night-food-kolkata" className="transition hover:text-gold">
                Late night food Kolkata
              </Link>
            </li>
            <li>
              <Link href="/checkout" className="transition hover:text-gold">
                Checkout
              </Link>
            </li>
            <li>
              <Link href="/orders" className="transition hover:text-gold">
                My orders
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
                Refunds & Cancellations
              </Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="overflow-hidden px-4 pt-10 sm:px-6" aria-hidden="true">
        <p className="footer-giant mx-auto max-w-6xl whitespace-nowrap text-center text-[13.5vw] xl:text-[10rem]">
          BITE TALE
        </p>
      </div>
      <div className="border-t border-white/10 px-4 py-5 text-center text-xs leading-relaxed text-[#a89880]">
        © 2026 The Bite Tale · Made with fire in Kolkata
        <br />
        No GST charged
        {settings.fssai ? ` · FSSAI Lic. No.: ${settings.fssai}` : ""}
      </div>
    </footer>
  );
}