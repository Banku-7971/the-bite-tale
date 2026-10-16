import type { Metadata } from "next";
import { Fraunces, Geist } from "next/font/google";
import "./globals.css";
import Cursor from "@/components/Cursor";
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
    default: `${SITE_NAME} — Order Food Online in Kolkata | Rolls, Bowls, Pasta & Maggie`,
    template: `%s — ${SITE_NAME}`,
  },
  description:
    "The Bite Tale is Kolkata's late-night cloud kitchen on Beadon Street. Order healthy protein bowls, grilled sandwiches, creamy pasta and maggie online — hot delivery across central Kolkata.",
  keywords: [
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
    title: `${SITE_NAME} — Order Food Online in Kolkata`,
    description:
      "Healthy bowls, grilled sandwiches, creamy pasta & maggie — cooked fresh on Beadon Street, delivered hot across Kolkata.",
    images: [{ url: "/logo.jpg", width: 1080, height: 1080, alt: "The Bite Tale logo" }],
  },
  twitter: {
    card: "summary",
    title: `${SITE_NAME} — Order Food Online in Kolkata`,
    description:
      "Healthy bowls, grilled sandwiches, creamy pasta & maggie — delivered hot across Kolkata.",
    images: ["/logo.jpg"],
  },
  icons: { icon: "/logo.jpg" },
};

// Bare shell only — site chrome lives in (site)/layout, admin chrome in admin/.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${display.variable} h-full antialiased`}
    >
      <body className="grain flex min-h-full flex-col bg-night text-cream">
        {/* Boot loader — pure CSS, shows on open/reload then hides itself */}
        <div className="boot-loader" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.jpg" alt="" />
          <p>THE BITE TALE</p>
          <span className="boot-bar">
            <span />
          </span>
        </div>
        <Cursor />
        {children}
      </body>
    </html>
  );
}
