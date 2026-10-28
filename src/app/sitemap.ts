// src/app/sitemap.ts
import { MetadataRoute } from 'next';
import { supabaseServer } from '@/lib/supabase/server'; // adjust to your server helper

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://thebitetale.com';

  // Static routes
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}`, lastModified: new Date(), changeFrequency: 'daily', priority: 1.0 },
    { url: `${baseUrl}/shop`, lastModified: new Date(), changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/about`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/privacy`, lastModified: new Date(), changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/refunds`, lastModified: new Date(), changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/terms`, lastModified: new Date(), changeFrequency: 'yearly', priority: 0.3 },
  ];

  // Fetch dynamic dish slugs
  let dishRoutes: MetadataRoute.Sitemap = [];
  try {
    const supabase = await supabaseServer();
    const { data: dishes } = await supabase.from('dishes').select('slug, updated_at');
    
    if (dishes) {
      dishRoutes = dishes.map((dish) => ({
        url: `${baseUrl}/dish/${dish.slug}`,
        lastModified: dish.updated_at ? new Date(dish.updated_at) : new Date(),
        changeFrequency: 'weekly',
        priority: 0.8,
      }));
    }
  } catch (err) {
    console.error('Error generating dynamic sitemap:', err);
  }

  return [...staticRoutes, ...dishRoutes];
}