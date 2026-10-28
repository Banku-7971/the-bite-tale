import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://the-bite-tale.vercel.app';

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/admin67/',
        '/bills67/',
        '/api/',
        '/checkout',
        '/orders',
        '/order/success',
        '/login',
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}