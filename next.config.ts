import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/**
 * Content-Security-Policy.
 *
 * A nonce-based policy would be stricter, but Next.js can only attach a
 * nonce to dynamically rendered pages — this app ships statically prerendered
 * and PPR-cached routes, so a nonce would throw all of that away. This is
 * the documented "without nonces" variant: everything is pinned to an
 * explicit origin list and `object-src` / `base-uri` / `form-action` /
 * `frame-ancestors` are locked down, so the only thing still permitted is
 * inline script — and the app never renders user input as HTML.
 */
const csp = [
  "default-src 'self'",
  // 'unsafe-inline' is required for the Next.js RSC bootstrap payload.
  // No third-party script origins beyond Cloudflare Turnstile.
  `script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com${
    isDev ? " 'unsafe-eval'" : ""
  }`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co https://challenges.cloudflare.com",
  "font-src 'self' data:",
  // Supabase REST/Auth + Turnstile + (dev) HMR websockets.
  `connect-src 'self' https://*.supabase.co https://challenges.cloudflare.com${
    isDev ? " ws: wss:" : ""
  }`,
  "frame-src https://challenges.cloudflare.com",
  "worker-src 'self' blob:",
  "media-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  // Legacy IE filter causes more harm than good on modern browsers.
  { key: "X-XSS-Protection", value: "0" },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "Content-Security-Policy", value: csp },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
