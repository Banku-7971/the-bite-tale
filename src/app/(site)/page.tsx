import {
  Bestsellers,
  CategoriesStrip,
  CtaBanner,
  Hero,
  Marquee,
  WhyUs,
} from "@/components/HomeSections";
import { getBestsellers, getCategories, getMenuItems } from "@/lib/menu";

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
