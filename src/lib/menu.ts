import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { Category, MenuItem } from "./dishes";

export type { Category, MenuItem };

// Dishes of one category, for the keyword landing pages. Falls back to an
// empty list (never throws) so a bad slug can't take a page down.
export async function getDishesByCategory(
  slug: string
): Promise<MenuItem[]> {
  const all = await getMenuItems().catch(() => []);
  return all.filter((m) => m.categories?.slug === slug);
}

// Every menu read is tagged "dishes" so an admin edit can expire them all
// immediately with updateTag("dishes") in the admin menu actions.
const MENU_TAG = "dishes";

// NOTE: these never throw — pages fall back to empty menus instead of
// failing the build if Supabase is briefly unreachable.
export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(MENU_TAG);
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) throw error;
    return data ?? [];
  } catch (e) {
    console.error("getCategories failed:", e);
    return [];
  }
}

export async function getMenuItems(): Promise<MenuItem[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(MENU_TAG);
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("menu_items")
      .select("*, categories(name,slug)")
      .order("is_bestseller", { ascending: false });
    if (error) throw error;
    // Unavailable dishes are returned too — the shop shows them marked
    // "Not available" instead of hiding them. Ordering keeps the
    // orderable dishes on top.
    return ((data ?? []) as MenuItem[]).sort(
      (a, b) => Number(b.is_available) - Number(a.is_available)
    );
  } catch (e) {
    console.error("getMenuItems failed:", e);
    return [];
  }
}

export async function getBestsellers(): Promise<MenuItem[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(MENU_TAG);
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("menu_items")
      .select("*, categories(name,slug)")
      .eq("is_bestseller", true)
      .limit(8);
    if (error) throw error;
    // Same rule as the full menu: a switched-off bestseller keeps its card,
    // greyed out, instead of disappearing from the home page.
    return ((data ?? []) as MenuItem[])
      .sort((a, b) => Number(b.is_available) - Number(a.is_available))
      .slice(0, 4);
  } catch (e) {
    console.error("getBestsellers failed:", e);
    return [];
  }
}
