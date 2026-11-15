import Link from "next/link";
import { notFound } from "next/navigation";
import { getMenuItems } from "@/lib/menu";
import {
  getDishBySlug,
  getRatingSummary,
  getReviews,
} from "@/lib/reviews";
import DishCard from "@/components/DishCard";
import DishDetail from "./DishDetail";
import ReviewsSection from "./ReviewsSection";
import { SITE_URL, canonical } from "@/lib/site";
import { dishPhoto } from "@/lib/dish-art";

export async function generateStaticParams() {
  const menu = await getMenuItems().catch(() => []);
  return menu.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const dish = await getDishBySlug((await params).slug);
  if (!dish) {
    return {
      title: "Dish Not Found",
      description: "Dish details.",
    };
  }
  const shot = dishPhoto(dish);
  const og = shot ? (shot.startsWith("http") ? shot : `${SITE_URL}${shot}`) : `${SITE_URL}/logo.jpg`;
  return {
    title: `${dish.name} — Order Online in Kolkata`,
    description: `${dish.description} Order ${dish.name} online from The Bite Tale, Kolkata — ₹${dish.price_inr}.`,
    alternates: { canonical: canonical(`/dish/${dish.slug}`) },
    openGraph: {
      title: `${dish.name} — The Bite Tale`,
      description: dish.description,
      images: [{ url: og, alt: dish.name }],
      type: "website" as const,
    },
  };
}

export default async function DishPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const dish = await getDishBySlug(slug);
  if (!dish) notFound();

  const [reviews, summary, menu] = await Promise.all([
    getReviews(dish.id).catch(() => []),
    getRatingSummary(dish.id).catch(() => ({ avg: 0, count: 0, dist: [0, 0, 0, 0, 0] as [number, number, number, number, number] })),
    getMenuItems().catch(() => []),
  ]);
  const related = menu
    .filter((m) => m.id !== dish.id && m.category_id === dish.category_id)
    .slice(0, 4);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <nav className="text-sm text-sand/90">
        <Link href="/" className="transition hover:text-gold">Home</Link>
        {" / "}
        <Link href="/shop" className="transition hover:text-gold">Shop</Link>
        {" / "}
        <span className="text-cream">{dish.name}</span>
      </nav>

      <DishDetail dish={dish} summary={summary} />

      <div id="reviews" className="scroll-mt-24">
        <ReviewsSection
          menuItemId={dish.id}
          slug={dish.slug}
          initialReviews={reviews}
          summary={summary}
        />
      </div>

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-2xl font-bold">Pairs well with</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item, i) => (
              <DishCard key={item.id} item={item} index={i} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
