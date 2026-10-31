import Link from "next/link";
import SeoLandingPage, { type Faq } from "@/components/SeoLandingPage";
import { getDishesByCategory } from "@/lib/menu";
import { canonical, SITE_NAME } from "@/lib/site";

export const metadata = {
  title: "Grilled Sandwich Delivery in Kolkata — Order Online",
  description:
    "Order grilled sandwiches online in Kolkata. Chicken Ember, Egg Royale and Veg Loaded — pressed golden and packed hot from our Beadon Street kitchen.",
  alternates: { canonical: canonical("/sandwich-kolkata") },
};

export default async function SandwichKolkataPage() {
  const items = await getDishesByCategory("sandwich");
  const faqs: Faq[] = [
    {
      q: "Where do your sandwiches come from?",
      a: "Every sandwich is pressed to order in our own kitchen on Haritaki Bagan Lane, near Beadon Street in north Kolkata — nothing is pre-made or reheated.",
    },
    {
      q: "Which areas of Kolkata do you deliver sandwiches to?",
      a: "Central and north Kolkata — Beadon Street, Shyambazar, College Street, BBD Bagh, Sealdah and the neighbouring localities. Delivery is free on orders of ₹499 and above.",
    },
    {
      q: "What are your best sandwiches?",
      a: "The Chicken Ember Sandwich (our bestseller), the Egg Royale boiled-egg sandwich, and the Veg Forest Sandwich for vegetarians. Each is ₹69–₹119 and packs a full meal.",
    },
    {
      q: "Can I pay cash on delivery?",
      a: "Yes — cash on delivery and UPI both work, whichever is easier. Nothing is charged until the food is in your hand.",
    },
  ];

  return (
    <SeoLandingPage
      eyebrow="Beadon Street · Kolkata"
      h1={
        <>
          Grilled sandwich delivery in <span className="text-gold">Kolkata</span>
        </>
      }
      intro="Crisp-toasted sandwiches pressed one at a time — smoky chicken, oozy egg and garden-fresh veg, packed the moment they leave the grill. Order online and we deliver hot across central and north Kolkata."
      faqs={faqs}
      items={items}
      whatsNewText={
        <>
          Our kitchen cooks to order, which is why the Chicken Ember Sandwich
          keeps coming back as everyone&apos;s reorder. {SITE_NAME} is open daily
          till 11 PM —{" "}
          <Link
            href="/late-night-food-kolkata"
            className="font-bold text-gold underline"
          >
            late-night ordering is live too
          </Link>{" "}
          if hunger hits after adda.
        </>
      }
    />
  );
}
