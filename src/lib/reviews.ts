import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { MenuItem } from "./dishes";
import { fallbackDishBySlug } from "./dish-art";

export type Review = {
  id: string;
  menu_item_id: string;
  rating: number;
  title: string;
  body: string;
  created_at: string;
};

export type RatingSummary = {
  avg: number;
  count: number;
  dist: [number, number, number, number, number];
};

export async function getDishBySlug(slug: string): Promise<MenuItem | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("dishes");
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("menu_items")
    .select("*, categories(name,slug)")
    .eq("slug", slug)
    .maybeSingle();
  if (error) return fallbackDishBySlug(slug);
  if (!data) return fallbackDishBySlug(slug);
  return data as MenuItem;
}

export async function getReviews(menuItemId: string): Promise<Review[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(`dish-reviews:${menuItemId}`);
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("reviews")
    .select("id,menu_item_id,rating,title,body,created_at")
    .eq("menu_item_id", menuItemId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) return [];
  return (data ?? []) as Review[];
}

export async function getRatingSummary(
  menuItemId: string
): Promise<RatingSummary> {
  "use cache";
  cacheLife("minutes");
  cacheTag(`dish-reviews:${menuItemId}`);
  const supabase = createPublicClient();
  const { data } = await supabase
    .from("reviews")
    .select("rating")
    .eq("menu_item_id", menuItemId)
    .limit(1000);
  const ratings = (data ?? []).map((r) => r.rating);
  const count = ratings.length;
  const dist: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  for (const r of ratings) dist[5 - r] += 1;
  return {
    avg: count ? ratings.reduce((n, r) => n + r, 0) / count : 0,
    count,
    dist,
  };
}
