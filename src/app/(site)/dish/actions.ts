"use server";

import { updateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getAdminUser } from "@/lib/admin";

export type ReviewResult = { ok: boolean; error?: string };

function clean(s: string, max: number) {
  return s.trim().replace(/\s+/g, " ").slice(0, max);
}

export async function upsertReview(input: {
  menuItemId: string;
  rating: number;
  title: string;
  body: string;
}): Promise<ReviewResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please log in to write a review." };

  const rating = Math.floor(Number(input.rating));
  const title = clean(input.title ?? "", 80);
  const body = clean(input.body ?? "", 1000);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    return { ok: false, error: "Pick a star rating." };
  if (body.length < 4)
    return { ok: false, error: "Tell us a little more (min 4 characters)." };

  const { data: dish } = await supabase
    .from("menu_items")
    .select("id")
    .eq("id", input.menuItemId)
    .maybeSingle();
  if (!dish) return { ok: false, error: "Dish not found." };

  // Update own review if it exists (never touches is_approved — the
  // database trigger pins it for non-admins anyway),
  // otherwise insert a fresh one.
  const { data: existing } = await supabase
    .from("reviews")
    .select("id")
    .eq("menu_item_id", input.menuItemId)
    .eq("user_id", user.id)
    .maybeSingle();

  const { error } = existing
    ? await supabase
        .from("reviews")
        .update({ rating, title, body })
        .eq("id", existing.id)
    : await supabase.from("reviews").insert({
        menu_item_id: input.menuItemId,
        user_id: user.id,
        rating,
        title,
        body,
        is_approved: true,
      });

  if (error) return { ok: false, error: "Could not save. Try again." };
  updateTag(`dish-reviews:${input.menuItemId}`);
  return { ok: true };
}

export async function deleteReview(input: {
  id: string;
}): Promise<ReviewResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please log in." };

  const { data: row } = await supabase
    .from("reviews")
    .select("id,user_id,menu_item_id")
    .eq("id", input.id)
    .maybeSingle();
  if (!row) return { ok: false, error: "Review not found." };

  const admin = await getAdminUser();
  if (row.user_id !== user.id && !admin)
    return { ok: false, error: "Not allowed." };

  const { error } = await supabase.from("reviews").delete().eq("id", input.id);
  if (error) return { ok: false, error: "Delete failed." };
  updateTag(`dish-reviews:${row.menu_item_id}`);
  return { ok: true };
}
