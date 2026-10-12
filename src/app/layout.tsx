import type { Metadata } from "next";
import { Fraunces, Geist } from "next/font/google";
import "./globals.css";
import SiteShell from "@/components/SiteShell";
import { getMenuItems } from "@/lib/menu";
import type { MenuItem } from "@/lib/dishes";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const display = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "600", "700", "900"],
});

export const metadata: Metadata = {
  title: "The Bite Tale — Kolkata Cloud Kitchen",
  description:
    "Biryani, rolls & desi-Chinese, cooked fresh in Salt Lake and delivered across Kolkata in ~35 mins.",
};

async function getYear() {
  "use cache";
  return new Date().getFullYear();
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  let menu: MenuItem[] = [];
  try {
    menu = await getMenuItems();
  } catch {
    menu = [];
  }
  const year = await getYear();

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${display.variable} h-full antialiased`}
    >
      <body className="grain flex min-h-full flex-col bg-night text-cream">
        <SiteShell menu={menu} year={year}>{children}</SiteShell>
      </body>
    </html>
  );
}
