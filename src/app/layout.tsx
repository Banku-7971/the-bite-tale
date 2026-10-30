import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { CartProvider } from "@/lib/cart";
import { SITE_URL, SITE_NAME } from "@/lib/site";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "The Bite Tale | Order Fresh Food, Combos & Snacks Online",
    template: "%s | The Bite Tale",
  },
  description:
    "Craving bold flavours? Order freshly prepared dishes, value combos, and snacks online from The Bite Tale with fast doorstep delivery.",
  keywords: [
    "The Bite Tale",
    "order food online",
    "food delivery",
    "combos",
    "snacks",
    "restaurant",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "The Bite Tale | Fresh Food & Combos Delivered Fast",
    description:
      "Order freshly prepared dishes, value combos, and snacks online from The Bite Tale.",
    url: SITE_URL,
    siteName: SITE_NAME,
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "/logo.jpg",
        width: 800,
        height: 600,
        alt: "The Bite Tale Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "The Bite Tale | Order Food Online",
    description:
      "Freshly prepared dishes, combos, and snacks delivered straight to your door.",
    images: ["/logo.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#2b2118",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} antialiased`}>
      <head>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="apple-touch-icon" href="/logo.jpg" />
        <link rel="manifest" href="/manifest.webmanifest" />
      </head>
      <body className="min-h-screen bg-night font-sans text-cream">
        <CartProvider>
          <Navbar />
          <main>{children}</main>
          <Footer />
        </CartProvider>
      </body>
    </html>
  );
}