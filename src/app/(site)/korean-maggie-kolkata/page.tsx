import SeoLandingPage, { type Faq } from "@/components/SeoLandingPage";
import { getDishesByCategory } from "@/lib/menu";
import { canonical } from "@/lib/site";

export const metadata = {
  title: "Korean Maggie in Kolkata — Spicy Maggi Delivery Online",
  description:
    "Craving Korean maggie? Order our Korean-spicy chilli garlic maggie online in Kolkata — chicken, veg or both — tossed to order and delivered hot from Beadon Street.",
  alternates: { canonical: canonical("/korean-maggie-kolkata") },
};

export default async function KoreanMaggiePage() {
  const items = await getDishesByCategory("maggie");
  const faqs: Faq[] = [
    {
      q: "Which Korean maggie do you make?",
      a: "The Korean Spicy Chilli Garlic Maggie, in chicken and veg versions — gochujang-style spice, garlic oil and a soft egg, tossed in a wok the moment you order. It is our most-ordered late-night dish.",
    },
    {
      q: "Is the Korean maggie very spicy?",
      a: "It has a real kick, Kolkata style — but tell us at checkout and the kitchen goes easy on the chilli. Add an extra egg (₹10) if you want it richer.",
    },
    {
      q: "Can I order maggie late at night in Kolkata?",
      a: "Yes, we take orders till 11 PM every day, and we deliver across central and north Kolkata — every order leaves the kitchen hot and sealed.",
    },
    {
      q: "How much does maggie delivery cost?",
      a: "Orders of ₹499 and above get free delivery. Below that, delivery starts at ₹29 depending on distance.",
    },
  ];

  return (
    <SeoLandingPage
      eyebrow="Beadon Street · Kolkata"
      h1={
        <>
          Korean maggie in <span className="text-gold">Kolkata</span>, tossed to
          order
        </>
      }
      intro="The one that made our name on late-night adda tables — Korean-spicy chilli garlic maggie, wok-tossed with garlic oil, spring onion and a runny egg. Chicken or veg, cooked only after you hit order."
      faqs={faqs}
      items={items}
    />
  );
}
