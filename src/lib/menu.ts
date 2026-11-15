import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { Category, MenuItem } from "./dishes";
import { FALLBACK_CATEGORIES, FALLBACK_DISHES } from "./dish-art";

export type { Category, MenuItem };

export async function getDishesByCategory(
  slug: string
): Promise<MenuItem[]> {
  const all = await getMenuItems().catch(() => []);
  return all.filter((m) => m.categories?.slug === slug);
}

const MENU_TAG = "dishes";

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
    return data && data.length > 0 ? data : FALLBACK_CATEGORIES;
  } catch (e) {
    console.error("getCategories failed:", e);
    return FALLBACK_CATEGORIES;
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
    if (!data || data.length === 0) return FALLBACK_DISHES;
    return (data as MenuItem[]).sort(
      (a, b) => Number(b.is_available) - Number(a.is_available)
    );
  } catch (e) {
    console.error("getMenuItems failed:", e);
    return FALLBACK_DISHES;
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
    if (!data || data.length === 0) {
      return FALLBACK_DISHES.filter((m) => m.is_bestseller).slice(0, 4);
    }
    return (data as MenuItem[])
      .sort((a, b) => Number(b.is_available) - Number(a.is_available))
      .slice(0, 4);
  } catch (e) {
    console.error("getBestsellers failed:", e);
    return FALLBACK_DISHES.filter((m) => m.is_bestseller).slice(0, 4);
  }
}
