"use server";

import { createClient } from "@/lib/supabase/server";
import { getAdminUser } from "@/lib/admin";
import { revalidatePath } from "next/cache";

type Result = { ok: boolean; error?: string };

export type ModifierGroupRow = {
  id: string;
  name: string;
  min_select: number;
  max_select: number;
};

export type ModifierOptionRow = {
  id: string;
  group_id: string;
  name: string;
  price_inr: number;
  sort_order: number;
};

/** Save a modifier group + its options in one shot. id = null means create. */
export async function saveModifierGroup(formData: FormData): Promise<Result> {
  if (!(await getAdminUser())) return { ok: false, error: "Not allowed." };

  const id = String(formData.get("id") ?? "").trim() || null;
  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  const minSelect = Number(formData.get("min_select")) || 0;
  const maxSelect = Number(formData.get("max_select")) || 1;
  const optionsRaw = String(formData.get("options_json") ?? "");

  if (name.length < 2) return { ok: false, error: "Group name too short." };
  if (minSelect < 0 || maxSelect < 1 || minSelect > maxSelect)
    return { ok: false, error: "min must be ≥ 0, max must be ≥ 1, and min ≤ max." };

  let options: ModifierOptionRow[];
  try {
    options = JSON.parse(optionsRaw || "[]");
  } catch {
    return { ok: false, error: "Options must be valid JSON." };
  }

  if (options.length === 0)
    return { ok: false, error: "Add at least one option." };
  if (options.length > 20)
    return { ok: false, error: "Max 20 options per group." };
  for (const o of options) {
    if (!o.name || o.name.length < 1 || o.name.length > 60)
      return { ok: false, error: "Every option needs a name (1–60 chars)." };
    if (!Number.isInteger(o.price_inr) || o.price_inr < 0 || o.price_inr > 500)
      return { ok: false, error: `Option "${o.name}" needs a price of ₹0–₹500.` };
  }

  const supabase = await createClient();
  let groupId: string;

  try {
    if (id) {
      const { error } = await supabase
        .from("modifier_groups")
        .update({ name, min_select: minSelect, max_select: maxSelect })
        .eq("id", id);
      if (error) return { ok: false, error: "Update failed." };
      groupId = id;

      // Replace all options for this group.
      await supabase.from("modifier_options").delete().eq("group_id", id);
    } else {
      const { data: inserted, error } = await supabase
        .from("modifier_groups")
        .insert({ name, min_select: minSelect, max_select: maxSelect })
        .select("id")
        .single();
      if (error || !inserted) return { ok: false, error: "Create failed." };
      groupId = inserted.id;
    }

    // Insert options.
    const optionRows = options.map((o, i) => ({
      group_id: groupId,
      name: o.name,
      price_inr: o.price_inr,
      sort_order: i,
    }));

    const { error } = await supabase.from("modifier_options").insert(optionRows);
    if (error) return { ok: false, error: "Save options failed." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Save failed." };
  }

  revalidatePath("/admin67/modifiers");
  return { ok: true };
}

export async function deleteModifierGroup(id: string): Promise<Result> {
  if (!(await getAdminUser())) return { ok: false, error: "Not allowed." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("modifier_groups")
    .delete()
    .eq("id", id);
  if (error) return { ok: false, error: "Delete failed." };
  revalidatePath("/admin67/modifiers");
  return { ok: true };
}

/** Fetch all modifier groups with their options (admin view). */
export async function listModifierGroups(): Promise<{
  groups: ModifierGroupRow[];
  options: ModifierOptionRow[];
}> {
  const supabase = await createClient();
  const [gRes, oRes] = await Promise.all([
    supabase
      .from("modifier_groups")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("modifier_options")
      .select("*")
      .order("group_id", { ascending: true })
      .order("sort_order", { ascending: true }),
  ]);
  return {
    groups: (gRes.data ?? []) as ModifierGroupRow[],
    options: (oRes.data ?? []) as ModifierOptionRow[],
  };
}

/** Link / unlink modifier groups to/from a dish. */
export async function setDishModifiers(formData: FormData): Promise<Result> {
  if (!(await getAdminUser())) return { ok: false, error: "Not allowed." };

  const dishId = String(formData.get("dish_id") ?? "").trim();
  const groupIdsRaw = String(formData.get("group_ids") ?? "").trim();
  const groupIds = groupIdsRaw ? groupIdsRaw.split(",").filter(Boolean) : [];

  if (!dishId) return { ok: false, error: "Dish id required." };

  const supabase = await createClient();

  const { data: dish } = await supabase
    .from("menu_items")
    .select("id")
    .eq("id", dishId)
    .maybeSingle();
  if (!dish) return { ok: false, error: "Dish not found." };

  await supabase
    .from("menu_item_modifier_groups")
    .delete()
    .eq("menu_item_id", dishId);

  if (groupIds.length > 0) {
    const rows = groupIds.map((gid) => ({
      menu_item_id: dishId,
      modifier_group_id: gid,
    }));
    const { error } = await supabase
      .from("menu_item_modifier_groups")
      .insert(rows);
    if (error) return { ok: false, error: "Link failed." };
  }

  revalidatePath("/admin67/menu");
  revalidatePath("/admin67/modifiers");
  return { ok: true };
}

/** Fetch modifier group ids linked to a dish. */
export async function getDishModifierGroupIds(dishId: string): Promise<string[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("menu_item_modifier_groups")
    .select("modifier_group_id")
    .eq("menu_item_id", dishId);
  return (data ?? []).map((r) => r.modifier_group_id);
}
