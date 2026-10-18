import {
  Bestsellers,
  CategoriesStrip,
  CtaBanner,
  Hero,
  Marquee,
  WhyUs,
} from "@/components/HomeSections";
import HeroScrubSection from "@/components/HeroScrubSection";
import { getBestsellers, getCategories, getMenuItems } from "@/lib/menu";

export default async function HomePage() {
  const [best, cats, menu] = await Promise.all([
    getBestsellers().catch(() => []),
    getCategories().catch(() => []),
    getMenuItems().catch(() => []),
  ]);

  return (
    <>
      <HeroScrubSection />
      <Hero dishCount={menu.length} catCount={cats.length} />
      <Marquee
        items={[
          "Tikka Rolls",
          "Chilli Chicken",
          "Malai Kebab",
          "Hakka Noodles",
          "Sondesh Fusion",
          "Free Delivery Over ₹499",
        ]}
      />
      {best.length > 0 && <Bestsellers items={best} />}
      <WhyUs />
      {cats.length > 0 && <CategoriesStrip cats={cats} />}
      <CtaBanner />
    </>
  );
}
