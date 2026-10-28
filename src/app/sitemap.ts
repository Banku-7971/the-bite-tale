import { MetadataRoute } from 'next';
import { createClient } from '@/lib/supabase/server';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://the-bite-tale.vercel.app';

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/shop`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${baseUrl}/refunds`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ];

  let dishRoutes: MetadataRoute.Sitemap = [];
  try {
    const supabase = await createClient();
    const { data: dishes } = await supabase.from('dishes').select('slug, updated_at');

    if (dishes && Array.isArray(dishes)) {
      dishRoutes = dishes
        .filter((dish: { slug?: string }) => Boolean(dish?.slug))
        .map((dish: { slug: string; updated_at?: string }) => ({
          url: `${baseUrl}/dish/${dish.slug}`,
          lastModified: dish.updated_at ? new Date(dish.updated_at) : new Date(),
          changeFrequency: 'weekly' as const,
          priority: 0.8,
        }));
    }
  } catch (error) {
    console.error('Sitemap fetch skipped:', error);
  }

  return [...staticRoutes, ...dishRoutes];
}