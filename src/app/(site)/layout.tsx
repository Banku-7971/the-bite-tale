import { cacheLife } from "next/cache";
import { primaryNumber } from "@/lib/settings-shared";
import SiteShell from "@/components/SiteShell";
import { getMenuItems } from "@/lib/menu";
import { getFestivalState, type FestivalState } from "@/lib/festivals";
import { getSiteSettings } from "@/lib/settings";
import { SITE_URL } from "@/lib/site";
import type { MenuItem } from "@/lib/dishes";

async function getYear() {
  "use cache";
  return new Date().getFullYear();
}

// Festival state refreshes every few minutes (dates flip at midnight IST).
async function getFestival(): Promise<FestivalState> {
  "use cache";
  cacheLife("minutes");
  return getFestivalState(new Date());
}

// Public site shell: navbar + cart + footer around shop pages only.
// Admin routes use their own layout and never load this.
export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let menu: MenuItem[] = [];
  try {
    menu = await getMenuItems();
  } catch {
    menu = [];
  }
  const [year, festival, settings] = await Promise.all([
    getYear(),
    getFestival(),
    getSiteSettings().catch(() => null),
  ]);

  // Price range follows the live menu instead of a hardcoded string.
  const prices = menu
    .map((m) => m.price_inr)
    .filter((p) => Number.isFinite(p) && p > 0);
  const priceRange = prices.length
    ? `₹${Math.min(...prices)}–₹${Math.max(...prices)}`
    : "₹₹";

  const kitLat = settings?.kitchenLat ?? 22.5854;
  const kitLng = settings?.kitchenLng ?? 88.3727;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: "The Bite Tale",
    slogan: "Every bite has a story",
    servesCuisine: ["North Indian", "Italian", "Fast Food", "Healthy"],
    priceRange,
    telephone: primaryNumber(settings ?? {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: settings?.address ?? "23/A Haritaki Bagan Lane, Kolkata 700006",
      addressLocality: "Kolkata",
      postalCode: "700006",
      addressCountry: "IN",
    },
    // Local-pack signals: exact kitchen location + the areas actually served.
    geo: {
      "@type": "GeoCoordinates",
      latitude: kitLat,
      longitude: kitLng,
    },
    areaServed: [
      { "@type": "City", name: "Kolkata" },
      { "@type": "Place", name: "Beadon Street" },
      { "@type": "Place", name: "Shyambazar" },
      { "@type": "Place", name: "College Street" },
      { "@type": "Place", name: "BBD Bagh" },
      { "@type": "Place", name: "Sealdah" },
    ],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Menu",
      itemListElement: [
        { "@type": "OfferCatalog", name: "Grilled sandwiches" },
        { "@type": "OfferCatalog", name: "Korean maggie" },
        { "@type": "OfferCatalog", name: "Pasta" },
        { "@type": "OfferCatalog", name: "Protein bowls" },
      ],
    },
    hasMenu: `${SITE_URL}/shop`,
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
          "Sunday",
        ],
        opens: "11:00",
        closes: "23:00",
      },
    ],
    openingHours: "Mo-Su 11:00-23:00",
    url: SITE_URL,
    image: `${SITE_URL}/logo.jpg`,
    acceptsReservations: "False",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          // Escape `<` so an address containing `</script>` can't break out
          // of this element and execute sitewide.
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <SiteShell
        menu={menu}
        year={year}
        festival={festival}
        settings={settings}
      >
        {children}
      </SiteShell>
    </>
  );
}
