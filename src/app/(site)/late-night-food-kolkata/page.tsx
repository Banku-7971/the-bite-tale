import SeoLandingPage, { type Faq } from "@/components/SeoLandingPage";
import { getBestsellers } from "@/lib/menu";
import { canonical } from "@/lib/site";

export const metadata = {
  title: "Late Night Food Delivery in Kolkata — Order Till 11 PM",
  description:
    "Hungry after 10 PM in Kolkata? Order late-night food online from The Bite Tale — Korean maggie, sandwiches and bowls, cooked to order and delivered till 11 PM across central Kolkata.",
  alternates: { canonical: canonical("/late-night-food-kolkata") },
};

export default async function LateNightFoodPage() {
  const items = await getBestsellers().catch(() => []);
  const faqs: Faq[] = [
    {
      q: "Till what time can I order food at night?",
      a: "We take orders every day until 11 PM. The kitchen keeps cooking till the last order of the night, so late hunger is never turned away.",
    },
    {
      q: "What do people order late at night from you?",
      a: "Korean-spicy chilli garlic maggie is the late-night king, followed by the Chicken Ember Sandwich and creamy pasta. Bowls go out fast to students studying late.",
    },
    {
      q: "Do you deliver late at night to all of Kolkata?",
      a: "We deliver across central and north Kolkata — including Beadon Street, Shyambazar, College Street, BBD Bagh and neighbouring areas — through the night ordering window.",
    },
    {
      q: "Is late-night delivery more expensive?",
      a: "No surge pricing, ever. The same ₹29 base delivery fee and free delivery over ₹499, day or night.",
    },
  ];

  return (
    <SeoLandingPage
      eyebrow="Open till 11 PM · 7 days"
      h1={
        <>
          Late night food delivery in <span className="text-gold">Kolkata</span>
        </>
      }
      intro="Rater adda, gorom khabar. When the study table stretches or pandal-hopping runs late, order hot food online till 11 PM — Korean maggie, grilled sandwiches and pasta, cooked the moment you send the order."
      faqs={faqs}
      items={items}
    />
  );
}
