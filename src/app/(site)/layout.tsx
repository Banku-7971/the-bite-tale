import SiteShell from "@/components/SiteShell";
import { getMenuItems } from "@/lib/menu";
import type { MenuItem } from "@/lib/dishes";

async function getYear() {
  "use cache";
  return new Date().getFullYear();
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
  const year = await getYear();

  return (
    <SiteShell menu={menu} year={year}>
      {children}
    </SiteShell>
  );
}
