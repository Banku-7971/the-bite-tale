import { getSiteSettings } from "@/lib/settings";
import { primaryNumber } from "@/lib/settings-shared";
import { canonical } from "@/lib/site";

export const metadata = {
  title: "Privacy Policy — The Bite Tale",
  alternates: { canonical: canonical("/privacy") },
};

function H({ children }: { children: React.ReactNode }) {
  return <h2 className="font-display mt-8 text-xl font-bold">{children}</h2>;
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 text-sm leading-relaxed text-sand/90">{children}</p>;
}

export default async function PrivacyPage() {
  const settings = await getSiteSettings().catch(() => null);
  const phone = primaryNumber(settings ?? {});

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold">Legal</p>
      <h1 className="font-display mt-2 text-4xl font-black">Privacy Policy</h1>
      <p className="mt-2 text-xs text-sand/90">Last updated: October 2026</p>

      <P>
        We collect only what your order needs — nothing more, and we never sell your
        data. This policy explains what we hold under India&apos;s DPDP Act, 2023.
      </P>
      <H>1. What we collect</H>
      <P>
        Name, 10-digit mobile number, delivery address and order contents — provided by
        you at checkout. We also see basic technical data (IP address) used only for
        fraud/abuse prevention. An account is required to order so we can keep spam
        and fake orders out.
      </P>
      <H>2. How we use it</H>
      <P>
        Solely to prepare, deliver and support your order: calling about delivery,
        handling refunds, and (rarely) informing you of menu changes. No marketing SMS
        without your consent.
      </P>
      <H>3. Delivery distance</H>
      <P>
        To work out the distance from our kitchen (and therefore your delivery
        charge) we look up the address you typed using OpenStreetMap Nominatim, a free
        open geocoding service. Only the address text is sent, the result is a
        coordinate we keep for 24 hours, and we never share your name or phone number
        with them. If you grant browser location permission we may compare it against
        that lookup, but the price is always calculated from your written address.
      </P>
      <H>4. Storage &amp; sharing</H>
      <P>
        Order data lives in our secured database (Supabase, Mumbai region) with
        row-level access controls. We share data only with delivery staff fulfilling
        your order, or with authorities when legally required.
      </P>
      <H>5. Retention &amp; your rights</H>
      <P>
        Order records are kept for tax/accounting purposes up to 8 years, then deleted.
        You may request a copy, correction or deletion of your personal data (subject
        to legal retention) by calling {phone}. We respond within 72 hours.
      </P>
      <H>6. Cookies</H>
      <P>
        We use only essential storage: your cart (on your device) and login sessions
        for staff. No advertising trackers.
      </P>
    </div>
  );
}
