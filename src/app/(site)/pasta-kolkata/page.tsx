import SeoLandingPage, { type Faq } from "@/components/SeoLandingPage";
import { getDishesByCategory } from "@/lib/menu";
import { canonical } from "@/lib/site";

export const metadata = {
  title: "Pasta Delivery in Kolkata — Creamy Red & White Sauce Pasta",
  description:
    "Order creamy white sauce and red sauce pasta online in Kolkata. Cooked to order with real cream — non-veg, veg and tandoori options delivered hot from Beadon Street.",
  alternates: { canonical: canonical("/pasta-kolkata") },
};

export default async function PastaKolkataPage() {
  const items = await getDishesByCategory("pasta");
  const faqs: Faq[] = [
    {
      q: "What pasta do you make?",
      a: "White sauce (creamy chicken), red sauce (tangy tomato non-veg) and a tandoori-style pasta — all tossed to order in real cream and spices, no packet sauces.",
    },
    {
      q: "Will the pasta still be hot on arrival?",
      a: "Yes — we seal every order in a hot-box pack the moment it leaves the wok, so it reaches you across Kolkata hot and creamy, not congealed.",
    },
    {
      q: "Do you have veg pasta?",
      a: "Every base can be made veg — just ask at checkout or in a note, and the kitchen swaps in paneer or garden vegetables.",
    },
    {
      q: "Which areas do you deliver pasta to?",
      a: "Central and north Kolkata, including Beadon Street, Shyambazar, College Street, BBD Bagh, Sealdah, Phoolbagan and neighbouring areas. Free delivery on ₹499+.",
    },
  ];

  return (
    <SeoLandingPage
      eyebrow="Beadon Street · Kolkata"
      h1={
        <>
          Pasta delivery in <span className="text-gold">Kolkata</span> — cooked
          to order
        </>
      }
      intro="Creamy white sauce, tangy red sauce or smoky tandoori — pasta tossed fresh for every order, packed hot and delivered across central and north Kolkata. No packet sauces, no reheated trays."
      faqs={faqs}
      items={items}
    />
  );
}
