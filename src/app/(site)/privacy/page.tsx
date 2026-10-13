export const metadata = { title: "Privacy Policy — The Bite Tale" };

function H({ children }: { children: React.ReactNode }) {
  return <h2 className="font-display mt-8 text-xl font-bold">{children}</h2>;
}

function P({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 text-sm leading-relaxed text-sand/75">{children}</p>;
}

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold">Legal</p>
      <h1 className="font-display mt-2 text-4xl font-black">Privacy Policy</h1>
      <p className="mt-2 text-xs text-sand/50">Last updated: October 2026</p>

      <P>
        We collect only what your order needs — nothing more, and we never sell your
        data. This policy explains what we hold under India&apos;s DPDP Act, 2023.
      </P>
      <H>1. What we collect</H>
      <P>
        Name, 10-digit mobile number, delivery address and order contents — provided by
        you at checkout. We also see basic technical data (IP address) used only for
        fraud/abuse prevention. No account is required to order.
      </P>
      <H>2. How we use it</H>
      <P>
        Solely to prepare, deliver and support your order: calling about delivery,
        handling refunds, and (rarely) informing you of menu changes. No marketing SMS
        without your consent.
      </P>
      <H>3. Storage &amp; sharing</H>
      <P>
        Order data lives in our secured database (Supabase, Mumbai region) with
        row-level access controls. We share data only with delivery staff fulfilling
        your order, or with authorities when legally required.
      </P>
      <H>4. Retention &amp; your rights</H>
      <P>
        Order records are kept for tax/accounting purposes up to 8 years, then deleted.
        You may request a copy, correction or deletion of your personal data (subject
        to legal retention) by calling +91 98765 43210. We respond within 72 hours.
      </P>
      <H>5. Cookies</H>
      <P>
        We use only essential storage: your cart (on your device) and login sessions
        for staff. No advertising trackers.
      </P>
    </div>
  );
}
