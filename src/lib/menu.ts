import { cacheLife } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { Category, MenuItem } from "./dishes";

export type { Category, MenuItem };

// NOTE: these never throw — pages fall back to empty menus instead of
// failing the build if Supabase is briefly unreachable.
export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("minutes");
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
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("menu_items")
      .select("*, categories(name,slug)")
      .eq("is_available", true)
      .order("is_bestseller", { ascending: false });
    if (error) throw error;
    return (data ?? []) as MenuItem[];
  } catch (e) {
    console.error("getMenuItems failed:", e);
    return [];
  }
}

export async function getBestsellers(): Promise<MenuItem[]> {
  "use cache";
  cacheLife("minutes");
  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("menu_items")
      .select("*, categories(name,slug)")
      .eq("is_available", true)
      .eq("is_bestseller", true)
      .limit(4);
    if (error) throw error;
    return (data ?? []) as MenuItem[];
  } catch (e) {
    console.error("getBestsellers failed:", e);
    return [];
  }
}
