import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  CalendarCheck,
  LogOut,
  ReceiptText,
  ShoppingBag,
  Users,
  LayoutGrid,
} from "lucide-react";
import { requireAdminPage } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

// POS routes always render per-request (session-dependent) â€” never static.
export const instant = false;

// The POS must never be indexed, ever.
export const metadata = {
  title: "POS Billing â€” The Bite Tale",
  robots: { index: false, follow: false, nocache: true },
};

const TABS = [
  { href: "/bills67", label: "New bill", icon: ShoppingBag, exact: true },
  { href: "/bills67/bills", label: "Bills", icon: ReceiptText },
  { href: "/bills67/tables", label: "Dine-in tables", icon: LayoutGrid },
  { href: "/bills67/customers", label: "Customers", icon: Users },
  { href: "/bills67/reports", label: "Reports", icon: BarChart3 },
  { href: "/bills67/day-close", label: "Day close", icon: CalendarCheck },
];

async function logout() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin67/login");
}

// Local import after the server action (import order below).

export default async function PosLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdminPage();

  return (
    <div className="flex min-h-screen bg-night">
      {/* â”€â”€ Sidebar â”€â”€ */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/10 bg-[#241a10] px-4 py-6 text-[#cfc2ad] lg:flex">
        <Link href="/bills67" className="flex items-center gap-2.5">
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
              POS Billing
            </span>
          </span>
        </Link>

        <nav className="mt-8 flex flex-1 flex-col gap-1">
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
          <Link
            href="/admin67"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-[#a89880] transition hover:bg-white/5 hover:text-[#faf3e6]"
          >
            <ArrowLeft className="h-4 w-4" /> Admin panel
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
        <header className="sticky top-0 z-40 flex items-center gap-3 overflow-x-auto border-b border-cream/10 bg-coal/90 px-4 py-3 backdrop-blur lg:hidden">
          <Link href="/bills67" className="flex shrink-0 items-center gap-2">
            <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full ring-2 ring-gold/60">
              <Image
                src="/logo.jpg"
                alt="The Bite Tale logo"
                fill
                sizes="32px"
                className="object-cover"
              />
            </span>
            <span className="font-display text-sm font-bold text-[#faf3e6]">
              POS
            </span>
          </Link>
          <nav className="flex shrink-0 items-center gap-2">
            {TABS.map((t) => (
              <Link
                key={t.href}
                href={t.href}
                className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-cream/15 px-3 py-1.5 text-xs font-bold text-sand/90 transition hover:text-cream"
              >
                <t.icon className="h-3.5 w-3.5" /> {t.label}
              </Link>
            ))}
            <Link
              href="/admin67"
              className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-cream/15 px-3 py-1.5 text-xs font-bold text-sand/90 transition hover:text-cream"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Admin
            </Link>
          </nav>
        </header>

        <main className="min-w-0 flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
