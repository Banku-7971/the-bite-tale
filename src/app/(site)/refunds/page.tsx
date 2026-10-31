import { getSiteSettings } from "@/lib/settings";
import { primaryNumber } from "@/lib/settings-shared";
import { canonical } from "@/lib/site";

export const metadata = {
  title: "Refunds & Cancellations — The Bite Tale",
  alternates: { canonical: canonical("/refunds") },
};

function H({ children }: { children: React.ReactNode }) {
  return <h2 className="font-display mt-8 text-xl font-bold">{children}</h2>;
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 text-sm leading-relaxed text-sand/90">{children}</p>;
}

export default async function RefundsPage() {
  const settings = await getSiteSettings().catch(() => null);
  const phone = primaryNumber(settings ?? {});

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold">Legal</p>
      <h1 className="font-display mt-2 text-4xl font-black">
        Refunds &amp; Cancellations
      </h1>
      <p className="mt-2 text-xs text-sand/90">Last updated: October 2026</p>

      <P>
        Our food is cooked fresh to order and perishable, so as a rule we do
        <strong> not offer refunds</strong>. Please read the one exception below.
      </P>
      <H>1. The only exception: inedible food</H>
      <P>
        If your food arrives spoiled, contaminated or otherwise not consumable,
        call {phone} within 2 hours with your order number and a clear photo.
        After verification we give you a free replacement or a full UPI refund
        within 3 working days — your choice. The refund covers everything you
        paid for the order: the dish, its add-ons and the delivery fee.
      </P>
      <H>2. Taste, spice and portion preferences</H>
      <P>
        Too spicy, too mild, or simply not to your taste is not grounds for a
        refund — but tell us anyway. Genuine feedback shapes the menu, and
        repeat issues with a dish get it reworked or removed.
      </P>
      <H>3. Late delivery</H>
      <P>
        Every dish is cooked after you order, so we don&apos;t quote delivery-time
        promises. If your order is ever unusually late (outside rain, festival or
        traffic disruptions), call {phone} — we&apos;ll make it right with a
        complimentary add-on on your next order.
      </P>
      <H>4. Cancellations</H>
      <P>
        You may cancel free of charge within 5 minutes of ordering by calling{" "}
        {phone}. Once food hits the flame, cancellation isn&apos;t possible. If WE
        cancel your order for any reason, you always get a full refund.
      </P>
    </div>
  );
}
