import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import {
  BarChart3,
  LogOut,
  ReceiptText,
  Settings2,
  UtensilsCrossed,
} from "lucide-react";
import { requireAdminPage } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

// Admin routes always render per-request (session-dependent) — never static.
export const instant = false;

const TABS = [
  { href: "/admin", label: "Dashboard", icon: BarChart3 },
  { href: "/admin/orders", label: "Orders", icon: ReceiptText },
  { href: "/admin/menu", label: "Menu", icon: UtensilsCrossed },
  { href: "/admin/settings", label: "Settings", icon: Settings2 },
];

async function logout() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdminPage();

  return (
    <div className="min-h-screen bg-night">
      <header className="border-b border-cream/10 bg-coal/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3 sm:px-6">
          <span className="mr-2 flex items-center gap-2">
            <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full ring-2 ring-gold/60">
              <Image src="/logo.jpg" alt="The Bite Tale logo" fill sizes="32px" className="object-cover" />
            </span>
            <span className="font-display font-bold">Admin</span>
          </span>
          {TABS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className="flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold text-sand/70 transition hover:bg-cream/5 hover:text-cream"
            >
              <t.icon className="h-4 w-4" /> {t.label}
            </Link>
          ))}
          <span className="ml-auto flex items-center gap-2">
            <Link
              href="/"
              className="rounded-full border border-cream/15 px-4 py-2 text-sm font-semibold text-sand/70 transition hover:text-cream"
            >
              View site
            </Link>
            <form action={logout}>
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-full bg-chili/15 px-4 py-2 text-sm font-bold text-chili transition hover:bg-chili/25"
              >
                <LogOut className="h-4 w-4" /> Logout
              </button>
            </form>
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
