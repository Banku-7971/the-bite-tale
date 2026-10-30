import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import {
  BarChart3,
  ExternalLink,
  LogOut,
  Menu,
  ReceiptText,
  Save,
  Settings2,
  ShoppingBag,
  Timer,
  TrendingUp,
  UtensilsCrossed,
} from "lucide-react";
import { requireAdminPage } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";
import { getSiteSettings } from "@/lib/settings";
import KitchenToggle from "./KitchenToggle";

// Admin routes always render per-request (session-dependent) â€” never static.
export const instant = false;

// The back office must never be indexed, ever.
export const metadata = {
  title: "Kitchen Admin â€” The Bite Tale",
  robots: { index: false, follow: false, nocache: true },
};

const TABS = [
  { href: "/admin67", label: "Dashboard", icon: BarChart3 },
  { href: "/admin67/orders", label: "Orders", icon: ReceiptText },
  { href: "/admin67/kot", label: "Kitchen", icon: Timer },
  { href: "/admin67/sales", label: "Sales", icon: TrendingUp },
  { href: "/admin67/menu", label: "Menu", icon: UtensilsCrossed },
  { href: "/admin67/modifiers", label: "Modifiers", icon: Menu },
  { href: "/admin67/combos", label: "Combos", icon: Save },
  { href: "/admin67/settings", label: "Settings", icon: Settings2 },
];

async function logout() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin67/login");
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdminPage();

  const settings = await getSiteSettings().catch(() => null);
  const accepting = settings?.acceptingOrders ?? true;

  return (
    <div className="flex min-h-screen bg-night">
      {/* â”€â”€ Sidebar â”€â”€ */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/10 bg-[#241a10] px-4 py-6 text-[#cfc2ad] lg:flex">
        <Link href="/admin67" className="flex items-center gap-2.5">
          <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full ring-2 ring-gold/60">
            <Image
              src="/logo.jpg"
              alt="The Bite Tale logo"
              fill
              sizes="36px"
              className="object-cover"
            />
          </span>
          <span className="leading-tight">
            <span className="font-display block text-base font-bold text-[#faf3e6]">
              The Bite Tale
            </span>
            <span className="block text-[10px] font-bold uppercase tracking-[0.22em] text-gold">
              Kitchen Admin
            </span>
          </span>
        </Link>

        <Link
          href="/bills67"
          className="mt-6 flex items-center gap-3 rounded-xl bg-gold px-3 py-2.5 text-sm font-black text-[#221809] shadow-lg shadow-gold/20 transition hover:brightness-110"
        >
          <ShoppingBag className="h-4 w-4" /> POS Billing
        </Link>

        <nav className="mt-4 flex flex-1 flex-col gap-1">
          {TABS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#a89880] transition hover:bg-white/5 hover:text-[#faf3e6]"
            >
              <t.icon className="h-4 w-4" /> {t.label}
            </Link>
          ))}
        </nav>

        <div className="space-y-2">
          <KitchenToggle accepting={accepting} compact />
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#a89880] transition hover:bg-white/5 hover:text-[#faf3e6]"
          >
            <ExternalLink className="h-4 w-4" /> View site
          </Link>
          <form action={logout}>
            <button
              type="submit"
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-chili transition hover:bg-chili/10"
            >
              <LogOut className="h-4 w-4" /> Log out
            </button>
          </form>
        </div>
      </aside>

      {/* â”€â”€ Mobile bar â”€â”€ */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex items-center gap-3 border-b border-cream/10 bg-coal/90 px-4 py-3 backdrop-blur lg:hidden">
          <Link href="/admin67" className="flex items-center gap-2">
            <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full ring-2 ring-gold/60">
              <Image
                src="/logo.jpg"
                alt="The Bite Tale logo"
                fill
                sizes="32px"
                className="object-cover"
              />
            </span>
            <span className="font-display text-sm font-bold">Admin</span>
          </Link>
          <div className="ml-auto">
            <KitchenToggle accepting={accepting} />
          </div>
        </header>

        <nav className="nice-scroll flex gap-1 overflow-x-auto border-b border-cream/10 px-3 py-2 lg:hidden">
          <Link
            href="/bills67"
            className="flex shrink-0 items-center gap-1.5 rounded-full bg-gold px-3.5 py-1.5 text-xs font-black text-[#221809]"
          >
            <ShoppingBag className="h-3.5 w-3.5" /> POS Billing
          </Link>
          {TABS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className="flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold text-sand/90 transition hover:bg-cream/5 hover:text-cream"
            >
              <t.icon className="h-3.5 w-3.5" /> {t.label}
            </Link>
          ))}
        </nav>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
