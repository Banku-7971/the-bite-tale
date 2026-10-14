import { cacheLife } from "next/cache";
import SiteShell from "@/components/SiteShell";
import { getMenuItems } from "@/lib/menu";
import { getFestivalState, type FestivalState } from "@/lib/festivals";
import { getSiteSettings } from "@/lib/settings";
import type { MenuItem } from "@/lib/dishes";

async function getYear() {
  "use cache";
  return new Date().getFullYear();
}

// Festival state refreshes every few minutes (dates flip at midnight IST).
async function getFestival(): Promise<FestivalState> {
  "use cache";
  cacheLife("minutes");
  return getFestivalState(new Date());
}

// Public site shell: navbar + cart + footer around shop pages only.
// Admin routes use their own layout and never load this.
export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let menu: MenuItem[] = [];
  try {
    menu = await getMenuItems();
  } catch {
    menu = [];
  }
  const [year, festival, settings] = await Promise.all([
    getYear(),
    getFestival(),
    getSiteSettings().catch(() => null),
  ]);

  return (
    <SiteShell
      menu={menu}
      year={year}
      festival={festival}
      settings={settings}
    >
      {children}
    </SiteShell>
  );
}
