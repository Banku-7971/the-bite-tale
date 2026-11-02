import type { Metadata, Viewport } from "next";
import { Fraunces, Geist } from "next/font/google";
import "./globals.css";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const display = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "600", "700", "900"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `Kolkata's Best Food Shop — The Bite Tale | Order Food Online`,
    template: `%s — ${SITE_NAME}`,
  },
  description:
    "Kolkata's best food shop: The Bite Tale, a Beadon Street cloud kitchen. Order healthy protein bowls, grilled sandwiches, creamy pasta and maggie online — hot delivery across central Kolkata.",
  keywords: [
    "best food shop Kolkata",
    "Kolkata's best food shop",
    "food delivery Kolkata",
    "cloud kitchen Kolkata",
    "order food online Kolkata",
    "late night food Kolkata",
    "healthy bowls Kolkata",
    "grilled sandwiches Kolkata",
    "The Bite Tale",
  ],
  authors: [{ name: "The Bite Tale" }],
  creator: "The Bite Tale",
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: `Kolkata's Best Food Shop — The Bite Tale`,
    description:
      "Kolkata's best food shop — healthy bowls, grilled sandwiches, creamy pasta & maggie, cooked fresh on Beadon Street and delivered hot across Kolkata.",
    images: [{ url: "/og-social.png", width: 1200, height: 630, alt: "The Bite Tale — Kolkata Cloud Kitchen" }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — Order Food Online in Kolkata`,
    description:
      "Healthy bowls, grilled sandwiches, creamy pasta & maggie — delivered hot across Kolkata.",
    images: ["/og-social.png"],
  },
  icons: {
    icon: [{ url: "/favicon-32.png", sizes: "32x32", type: "image/png" }],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  manifest: "/manifest.webmanifest",
};

// Bare shell only — site chrome lives in (site)/layout, admin chrome in admin/.
export const viewport: Viewport = {
  themeColor: "#2b2118",
  width: "device-width",
  initialScale: 1,
};

// Sitewide WebSite schema — this is what Google reads for the "site name"
// above the blue link in search results. Without it, Google falls back to
// the domain's registered owner, which for *.vercel.app is literally
// "Vercel". Declare the brand explicitly. The SearchAction registers our
// site as search-capable, which lets Google show the sitelinks searchbox
// under the brand result (an actual GSC "enhancement").
export const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  alternateName: ["The Bite Tale", "Bite Tale Kolkata"],
  url: SITE_URL,
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: `${SITE_URL}/shop?q={search_term_string}`,
    },
    "query-input": "required name=search_term_string",
  },
} as const;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${display.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Inline: skip boot splash if we've shown it this session. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(()=>{try{if(sessionStorage.getItem('bt-booted')){document.documentElement.setAttribute('data-boot','off');}else{sessionStorage.setItem('bt-booted','1');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="grain flex min-h-full flex-col bg-night text-cream">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(websiteJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        {/* Boot loader — pure CSS, shows on open/reload then hides itself.
            Hidden entirely on revisit via data-boot="off" on <html>. */}
        <div className="boot-loader" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-boot.jpg" alt="" />
          <p>THE BITE TALE</p>
          <span className="boot-bar">
            <span />
          </span>
        </div>
        {children}
      </body>
    </html>
  );
}
