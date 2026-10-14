import { Suspense } from "react";
import ShopClient from "@/components/ShopClient";
import { getCategories, getMenuItems } from "@/lib/menu";

export const metadata = {
  title: "Menu — The Bite Tale",
  description: "Full Kolkata cloud kitchen menu: biryani, rolls, Chinese, kebabs, desserts.",
};

export default async function ShopPage() {
  const [cats, items] = await Promise.all([
    getCategories().catch(() => []),
    getMenuItems().catch(() => []),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold">
        The full spread
      </p>
      <h1 className="font-display mt-2 text-4xl font-black sm:text-5xl">
        Shop the menu
      </h1>
      <p className="mt-3 max-w-xl text-sand/70">
        Everything is cooked to order in Haritaki Bagan. Add to your thali and
        check out in a minute.
      </p>
      <div className="mt-8">
        <Suspense
          fallback={
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-64 animate-pulse rounded-2xl border border-cream/10 bg-card"
                />
              ))}
            </div>
          }
        >
          <ShopClient cats={cats} items={items} />
        </Suspense>
      </div>
    </div>
  );
}
