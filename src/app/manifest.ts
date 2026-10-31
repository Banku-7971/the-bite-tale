import type { MetadataRoute } from "next";

// PWA manifest. Google also reads `name` here when resolving the site name
// shown in search results — another signal for "The Bite Tale" (not Vercel).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "The Bite Tale — Kolkata Cloud Kitchen",
    short_name: "Bite Tale",
    description:
      "Kolkata's best food shop: healthy bowls, grilled sandwiches, creamy pasta and maggie, cooked fresh and delivered hot.",
    start_url: "/",
    display: "standalone",
    background_color: "#faf3e6",
    theme_color: "#2b2118",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/logo.jpg", sizes: "1080x1080", type: "image/jpeg", purpose: "maskable" },
    ],
  };
}
