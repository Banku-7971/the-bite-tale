import {
  Bestsellers,
  CategoriesStrip,
  CtaBanner,
  Hero,
  Marquee,
  WhyUs,
} from "@/components/HomeSections";
import { getBestsellers, getCategories, getMenuItems } from "@/lib/menu";
import type { Metadata } from "next";
import { canonical } from "@/lib/site";

export const metadata: Metadata = {
  // `absolute` so the root title template doesn't duplicate the brand.
  title: {
    absolute: "Kolkata's Best Food Shop — The Bite Tale | Order Food Online",
  },
  description:
    "Kolkata's best food shop: The Bite Tale, a Beadon Street cloud kitchen. Order healthy protein bowls, grilled sandwiches, creamy pasta and maggie online.",
  alternates: { canonical: canonical("/") },
};

export default async function HomePage() {
  const [best, cats, menu] = await Promise.all([
    getBestsellers().catch(() => []),
    getCategories().catch(() => []),
    getMenuItems().catch(() => []),
  ]);

  return (
    <>
      <Hero
        dishCount={menu.filter((m) => m.is_available !== false).length}
        catCount={cats.length}
      />
      <Marquee
        items={[
          "Protein Bowls & Crunch",
          "Freshly Grilled Sandwiches",
          "Creamy Pasta Affair",
          "Korean Spicy Maggie",
          "Extra Egg +₹10 · Extra Chicken +₹20",
          "Free Delivery within 2 km",
        ]}
      />
      {best.length > 0 && <Bestsellers items={best} />}
      <WhyUs />
      {cats.length > 0 && <CategoriesStrip cats={cats} />}
      <CtaBanner />
    </>
  );
}
