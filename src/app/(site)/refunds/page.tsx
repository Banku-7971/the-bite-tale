export const metadata = { title: "Refunds & Cancellations — The Bite Tale" };

function H({ children }: { children: React.ReactNode }) {
  return <h2 className="font-display mt-8 text-xl font-bold">{children}</h2>;
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 text-sm leading-relaxed text-sand/75">{children}</p>;
}

export default function RefundsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold">Legal</p>
      <h1 className="font-display mt-2 text-4xl font-black">
        Refunds &amp; Cancellations
      </h1>
      <p className="mt-2 text-xs text-sand/50">Last updated: October 2026</p>

      <P>
        Food is perishable and cooked to order, so cancellations are limited — but if
        we get it wrong, we make it right. Call +91 98765 43210 within 24 hours with
        your order number.
      </P>
      <H>1. Cancellations</H>
      <P>
        You may cancel free of charge within 5 minutes of ordering by phone. Once food
        hits the flame, cancellation isn&apos;t possible (COD orders simply refused at
        the door will be blacklisted).
      </P>
      <H>2. Wrong, missing or unsafe items</H>
      <P>
        Photo proof within 2 hours of delivery gets you a free replacement on your next
        order or a UPI refund within 3 working days — your choice.
      </P>
      <H>3. Late delivery</H>
      <P>
        Deliveries beyond 60 minutes (outside rain/festival disruptions) earn a free
        roll on your next order. Delivery is free on all orders above ₹499 in any case.
      </P>
      <H>4. How refunds are paid</H>
      <P>
        COD orders: UPI refund to the number on the order. UPI orders: reversal to the
        source account. Refunds never exceed the amount paid for the affected items.
      </P>
    </div>
  );
}
