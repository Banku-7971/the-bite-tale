import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { getMenuItems } from "@/lib/menu";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const menu = await getMenuItems().catch(() => []);
  const dishes = menu
    .filter((m) => m.is_available)
    .map((m) => ({
      url: `${SITE_URL}/dish/${m.slug}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));

  return [
    { url: SITE_URL, lastModified: new Date(), changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/shop`, lastModified: new Date(), changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE_URL}/terms`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${SITE_URL}/refunds`, changeFrequency: "yearly", priority: 0.2 },
    ...dishes,
  ];
}
