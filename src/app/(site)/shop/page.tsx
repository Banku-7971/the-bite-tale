import ShopClient from "@/components/ShopClient";
import { getCategories, getMenuItems } from "@/lib/menu";
import { canonical } from "@/lib/site";

// URL filters are read on the server; this route renders per-request.
export const instant = false;

export const metadata = {
  title: "Full Menu - Order Online",
  description: "Full Kolkata cloud kitchen menu: bowls, sandwiches, pasta, maggie.",
  alternates: { canonical: canonical("/shop") },
};

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string; veg?: string; best?: string; max?: string }>;
}) {
  const sp = await searchParams;
  const [cats, items] = await Promise.all([
    getCategories().catch(() => []),
    getMenuItems().catch(() => []),
  ]);
  const valid = new Set(cats.map((c) => c.slug));
  const initialCat = sp.cat && valid.has(sp.cat) ? sp.cat : "all";
  const max = Number(sp.max);
  const initialMax = Number.isFinite(max) && max > 0 ? max : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold">
        The full spread
      </p>
      <h1 className="font-display mt-2 text-4xl font-black sm:text-5xl">
        Shop the menu
      </h1>
      <p className="mt-3 max-w-xl text-sand/90">
        Everything is cooked to order in Haritaki Bagan. Add to your cart and
        check out in a minute.
      </p>
      <div className="mt-8">
        <ShopClient
          cats={cats}
          items={items}
          initialCat={initialCat}
          initialVeg={sp.veg === "1"}
          initialBest={sp.best === "1"}
          initialMax={initialMax}
        />
      </div>
    </div>
  );
}
