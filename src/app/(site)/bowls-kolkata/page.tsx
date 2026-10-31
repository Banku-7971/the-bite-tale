import SeoLandingPage, { type Faq } from "@/components/SeoLandingPage";
import { getDishesByCategory } from "@/lib/menu";
import { canonical } from "@/lib/site";

export const metadata = {
  title: "Protein Bowls & Healthy Food Delivery in Kolkata",
  description:
    "Order protein bowls and healthy meals online in Kolkata. Egg paneer, soya and veg bowls built protein-first — cooked fresh on Beadon Street and delivered hot.",
  alternates: { canonical: canonical("/bowls-kolkata") },
};

export default async function BowlsKolkataPage() {
  const items = await getDishesByCategory("bowls");
  const faqs: Faq[] = [
    {
      q: "What is in your protein bowls?",
      a: "Every bowl is built protein-first: a base of rice or greens, eggs or paneer or soya chunks, fresh vegetables and our house sauces. The Egg Paneer Bowl and Soya Egg Bowl are the bestsellers.",
    },
    {
      q: "Are the bowls suitable for a light dinner?",
      a: "Yes — they are filling without being heavy, and the kitchen will go easy on rice or oil if you ask in the order note.",
    },
    {
      q: "Do vegetarian bowls cost less?",
      a: "Veg bowls start from ₹79, and every bowl is priced honestly — see the live menu for exact prices, which also include add-ons like extra egg (₹10) or extra chicken (₹20).",
    },
    {
      q: "Can I meal-plan with bowls?",
      a: "Yes — message us on WhatsApp with the days you need and we will suggest a weekly set that suits your diet and repeats your favourites.",
    },
  ];

  return (
    <SeoLandingPage
      eyebrow="Beadon Street · Kolkata"
      h1={
        <>
          Protein bowls &amp; healthy food delivery in{" "}
          <span className="text-gold">Kolkata</span>
        </>
      }
      intro="Protein-first bowls for people who train, study late or just eat clean — eggs, paneer, soya, rice and vegetables, cooked fresh on order. Honest Kolkata pricing, no delivery ambush."
      faqs={faqs}
      items={items}
    />
  );
}
