import { cacheLife } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { Category, MenuItem } from "./dishes";

export type { Category, MenuItem };

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("minutes");
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) throw new Error("Could not load categories");
  return data ?? [];
}

export async function getMenuItems(): Promise<MenuItem[]> {
  "use cache";
  cacheLife("minutes");
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("menu_items")
    .select("*, categories(name,slug)")
    .eq("is_available", true)
    .order("is_bestseller", { ascending: false });
  if (error) throw new Error("Could not load menu");
  return (data ?? []) as MenuItem[];
}

export async function getBestsellers(): Promise<MenuItem[]> {
  "use cache";
  cacheLife("minutes");
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("menu_items")
    .select("*, categories(name,slug)")
    .eq("is_available", true)
    .eq("is_bestseller", true)
    .limit(4);
  if (error) throw new Error("Could not load bestsellers");
  return (data ?? []) as MenuItem[];
}
