import type { Metadata } from "next";
import { Fraunces, Geist } from "next/font/google";
import "./globals.css";
import Cursor from "@/components/Cursor";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const display = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "600", "700", "900"],
});

export const metadata: Metadata = {
  title: "The Bite Tale — Kolkata Cloud Kitchen",
  description:
    "Rolls, desi-Chinese, kebabs & sondesh desserts, cooked fresh in North Kolkata and delivered across the city.",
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
