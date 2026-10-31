import { MetadataRoute } from 'next';
import { createPublicClient } from '@/lib/supabase/public';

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
    // Keyword landing pages — commercial-intent queries with no local
    // competition ("korean maggie kolkata", "pasta delivery kolkata").
    {
      url: `${baseUrl}/sandwich-kolkata`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/korean-maggie-kolkata`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/pasta-kolkata`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/bowls-kolkata`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/late-night-food-kolkata`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
  ];

  let dishRoutes: MetadataRoute.Sitemap = [];
  try {
    // Cookie-free client (works during prerender) reading the real table.
    // This route historically queried a non-existent `dishes` table while
    // swallowing the error — so every dish URL silently vanished from the
    // sitemap and Google could only find dish pages by accident.
    // (menu_items has no updated_at column, so lastmod is the fetch time.)
    const supabase = createPublicClient();
    const { data: dishRows, error } = await supabase
      .from('menu_items')
      .select('slug')
      .order('slug');

    if (error) throw error;

    if (dishRows && Array.isArray(dishRows)) {
      dishRoutes = dishRows
        .filter((d: { slug?: string }) => Boolean(d?.slug))
        .map((d: { slug: string }) => ({
          url: `${baseUrl}/dish/${d.slug}`,
          lastModified: new Date(),
          changeFrequency: 'weekly' as const,
          priority: 0.8,
        }));
    }
  } catch (error) {
    console.error('Sitemap fetch skipped:', error);
  }

  return [...staticRoutes, ...dishRoutes];
}