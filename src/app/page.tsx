import {
  Bestsellers,
  CategoriesStrip,
  CtaBanner,
  Hero,
  Marquee,
  WhyUs,
} from "@/components/HomeSections";
import { getBestsellers, getCategories } from "@/lib/menu";

export default async function HomePage() {
  const [best, cats] = await Promise.all([
    getBestsellers().catch(() => []),
    getCategories().catch(() => []),
  ]);

  return (
    <>
      <Hero />
      <Marquee
        items={[
          "Kolkata Biryani",
          "Tikka Rolls",
          "Chilli Chicken",
          "Malai Kebab",
          "Sondesh Fusion",
          "35-min Delivery",
        ]}
      />
      {best.length > 0 && <Bestsellers items={best} />}
      <WhyUs />
      {cats.length > 0 && <CategoriesStrip cats={cats} />}
      <CtaBanner />
    </>
  );
}
