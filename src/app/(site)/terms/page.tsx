import { getSiteSettings } from "@/lib/settings";
import { primaryNumber } from "@/lib/settings-shared";
import { canonical } from "@/lib/site";

export const metadata = {
  title: "Terms of Service — The Bite Tale",
  alternates: { canonical: canonical("/terms") },
};

function H({ children }: { children: React.ReactNode }) {
  return <h2 className="font-display mt-8 text-xl font-bold">{children}</h2>;
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 text-sm leading-relaxed text-sand/90">{children}</p>;
}

export default async function TermsPage() {
  const settings = await getSiteSettings().catch(() => null);
  const phone = primaryNumber(settings ?? {});
  const baseKm = settings?.baseKm ?? 2;
  const deliveryFee = settings?.deliveryFee ?? 39;
  const perKm = settings?.perKm ?? 8;
  const maxKm = settings?.maxKm ?? 12;
  const freeDeliveryAt = settings?.freeDeliveryAt ?? 499;
  // Placeholder values the admin panel may still hold ("[ADD YOUR NUMBER]")
  // are treated as unset so they can never render on the page.
  const rawFssai = settings?.fssai ?? "";
  const fssai = rawFssai && !rawFssai.includes("[") ? rawFssai : "";

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold">Legal</p>
      <h1 className="font-display mt-2 text-4xl font-black">Terms of Service</h1>
      <p className="mt-2 text-xs text-sand/90">Last updated: October 2026</p>

      <P>
        The Bite Tale (&quot;we&quot;, &quot;our&quot;) is a cloud kitchen operating from
        23/A Haritaki Bagan Lane, Kolkata 700006. By placing an order on this website you
        agree to these terms.
      </P>
      <H>1. Orders &amp; pricing</H>
      <P>
        All prices are in Indian Rupees and no GST is charged — we are a newly
        opened kitchen below the GST threshold. Optional extras (&quot;add-ons&quot;) you
        tick before checkout are charged as separate lines on the same bill. Menu items,
        prices and availability may change without notice. An order is confirmed only when
        you see the confirmation screen; we may cancel an order (with full refund) if an
        item is unavailable or an address is outside our delivery zone.
      </P>
      <H>2. Delivery &amp; fees</H>
      <P>
        Delivery is free within {baseKm} km of the kitchen. Farther addresses pay a
        ₹{deliveryFee} base fee plus ₹{perKm} for every additional started kilometre (we
        deliver up to {maxKm} km away). Orders of ₹{freeDeliveryAt} or more always get
        free delivery. Every dish is cooked after you order, so we do not quote
        delivery-time promises — the kitchen queue, traffic and weather decide when your
        doorbell rings. Please ensure someone is reachable on the phone number provided;
        undelivered orders after two contact attempts may be cancelled without refund.
      </P>
      <H>3. Food safety &amp; allergies</H>
      <P>
        Our kitchen follows FSSAI food-safety norms{fssai ? ` (FSSAI Lic. No.: ${fssai})` : ""}.
        Dishes may contain allergens (gluten, dairy, nuts, egg, soy). If you have a
        severe allergy, call {phone} before ordering — shared equipment means we cannot
        guarantee zero cross-contact.
      </P>
      <H>4. Fair use</H>
      <P>
        One account/phone number may place a reasonable number of orders. Automated
        ordering, order spam, payment abuse or chargeback fraud will lead to order
        cancellation and blacklisting of the number/address.
      </P>
      <H>5. Liability</H>
      <P>
        To the maximum extent permitted by law, our liability for any order is limited
        to the amount paid for that order. We are not liable for indirect losses. These
        terms are governed by the laws of India, with exclusive jurisdiction of the
        courts at Kolkata, West Bengal.
      </P>
      <H>6. Contact</H>
      <P>
        Grievances: phone {phone} (11 AM – 11 PM) or write to us from the
        address in the footer. We acknowledge complaints within 48 hours per the
        Consumer Protection (E-Commerce) Rules, 2020.
      </P>
    </div>
  );
}
