"use server";

import { createClient } from "@/lib/supabase/server";
import { getAdminUser } from "@/lib/admin";
import { revalidatePath } from "next/cache";

type Result = { ok: boolean; error?: string };

export type ComboGroupRow = {
  id: string;
  name: string;
  discount_inr: number;
};

export type ComboItemRow = {
  id: string;
  combo_id: string;
  menu_item_id: string;
  menu_item_name: string;
  qty: number;
  sort_order: number;
};

/** Save a combo meal + its component items. id = null means create. */
export async function saveComboGroup(formData: FormData): Promise<Result> {
  if (!(await getAdminUser())) return { ok: false, error: "Not allowed." };

  const id = String(formData.get("id") ?? "").trim() || null;
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const discountInr = Number(formData.get("discount_inr")) || 0;
  const itemsRaw = String(formData.get("items_json") ?? "");

  if (name.length < 2) return { ok: false, error: "Combo name too short." };
  if (!Number.isInteger(discountInr) || discountInr < 0 || discountInr > 5000)
    return { ok: false, error: "Discount must be ₹0–₹5,000." };

  let items: { menu_item_id: string; qty: number }[];
  try {
    items = JSON.parse(itemsRaw || "[]");
  } catch {
    return { ok: false, error: "Items must be valid JSON." };
  }

  if (items.length === 0)
    return { ok: false, error: "Add at least one item to the combo." };
  if (items.length > 15)
    return { ok: false, error: "Max 15 items per combo." };

  // Validate all referenced dishes exist.
  const menuItemIds = items.map((i) => i.menu_item_id).filter(Boolean);
  const supabase = await createClient();
  if (menuItemIds.length > 0) {
    const { data: found } = await supabase
      .from("menu_items")
      .select("id")
      .in("id", menuItemIds);
    const foundIds = new Set((found ?? []).map((r) => r.id));
    for (const it of items) {
      if (!foundIds.has(it.menu_item_id))
        return { ok: false, error: `Item "${it.menu_item_id}" not found on menu.` };
      if (!Number.isInteger(it.qty) || it.qty < 1 || it.qty > 20)
        return { ok: false, error: `Qty for "${it.menu_item_id}" must be 1–20.` };
    }
  }

  let comboId: string;
  try {
    if (id) {
      const { error } = await supabase
        .from("combo_groups")
        .update({ name, discount_inr: discountInr })
        .eq("id", id);
      if (error) return { ok: false, error: "Update failed." };
      comboId = id;
      await supabase.from("combo_items").delete().eq("combo_id", id);
    } else {
      const { data: inserted, error } = await supabase
        .from("combo_groups")
        .insert({ name, discount_inr: discountInr })
        .select("id")
        .single();
      if (error || !inserted) return { ok: false, error: "Create failed." };
      comboId = inserted.id;
    }

    const itemRows = items.map((it, i) => ({
      combo_id: comboId,
      menu_item_id: it.menu_item_id,
      qty: it.qty,
      sort_order: i,
    }));

    const { error } = await supabase.from("combo_items").insert(itemRows);
    if (error) return { ok: false, error: "Save items failed." };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Save failed." };
  }

  revalidatePath("/admin67/combos");
  revalidatePath("/admin67/menu");
  return { ok: true };
}

export async function deleteComboGroup(id: string): Promise<Result> {
  if (!(await getAdminUser())) return { ok: false, error: "Not allowed." };
  const supabase = await createClient();
  const { error } = await supabase.from("combo_groups").delete().eq("id", id);
  if (error) return { ok: false, error: "Delete failed." };
  revalidatePath("/admin67/combos");
  revalidatePath("/admin67/menu");
  return { ok: true };
}

/** Fetch all combos with their component items (admin view). */
export async function listComboGroups(): Promise<{
  combos: ComboGroupRow[];
  items: ComboItemRow[];
}> {
  const supabase = await createClient();
  const [cRes, iRes] = await Promise.all([
    supabase
      .from("combo_groups")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("combo_items")
      .select("id, combo_id, menu_item_id, qty, sort_order, menu_items(name)")
      .order("combo_id", { ascending: true })
      .order("sort_order", { ascending: true }),
  ]);

  const items = (iRes.data ?? []).map((r) => ({
    id: r.id,
    combo_id: r.combo_id,
    menu_item_id: r.menu_item_id,
    menu_item_name: (r.menu_items as unknown as { name: string } | null)?.name ?? "",
    qty: r.qty,
    sort_order: r.sort_order,
  })) as ComboItemRow[];

  return {
    combos: (cRes.data ?? []) as ComboGroupRow[],
    items,
  };
}
