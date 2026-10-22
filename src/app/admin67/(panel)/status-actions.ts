"use server";

import { revalidatePath, updateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getAdminUser } from "@/lib/admin";
import { SETTINGS_TAG } from "@/lib/settings";

export type StatusResult = {
  ok: boolean;
  error?: string;
  accepting?: boolean;
  closedNote?: string;
};

/** Global kill switch — pause or resume the whole kitchen. */
export async function setAcceptingOrders(
  accepting: boolean
): Promise<StatusResult> {
  if (!(await getAdminUser())) return { ok: false, error: "Not allowed." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("site_settings")
    .upsert(
      { key: "accepting_orders", value: accepting ? "true" : "false" },
      { onConflict: "key" }
    );
  if (error) return { ok: false, error: "Could not update the kitchen status." };

  updateTag(SETTINGS_TAG);
  revalidatePath("/admin67", "layout");
  return { ok: true, accepting };
}

/** The message customers see while the kitchen is paused. */
export async function setClosedNote(note: string): Promise<StatusResult> {
  if (!(await getAdminUser())) return { ok: false, error: "Not allowed." };

  const clean = String(note ?? "").trim().slice(0, 120);
  const supabase = await createClient();
  const { error } = await supabase
    .from("site_settings")
    .upsert({ key: "closed_note", value: clean }, { onConflict: "key" });
  if (error) return { ok: false, error: "Could not save the note." };

  updateTag(SETTINGS_TAG);
  revalidatePath("/admin67", "layout");
  return { ok: true, closedNote: clean };
}

/** Pause or resume a single dish without opening the editor. */
export async function setDishAvailable(
  id: string,
  available: boolean
): Promise<StatusResult> {
  if (!(await getAdminUser())) return { ok: false, error: "Not allowed." };
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return { ok: false, error: "Bad dish id." };
  }

  const supabase = await createClient();

  // Preferred path: the SECURITY DEFINER RPC, which checks is_admin()
  // itself and is immune to the table's row policies.
  const { data, error } = await supabase.rpc("set_dish_availability", {
    p_id: id,
    p_available: available,
  });

  if (!error) {
    if (!data) return { ok: false, error: "That dish no longer exists." };
    updateTag("dishes");
    revalidatePath("/admin67/menu");
    revalidatePath("/admin67");
    revalidatePath("/shop");
    revalidatePath("/");
    return { ok: true, accepting: available };
  }

  // The RPC is not installed yet (supabase/menu-availability-fix.sql has not
  // been run). Fall back to a direct write so the panel still works.
  if (error.code === "PGRST202" || /does not exist/i.test(error.message)) {
    const { error: directError } = await supabase
      .from("menu_items")
      .update({ is_available: available })
      .eq("id", id);
    if (!directError) {
      updateTag("dishes");
      revalidatePath("/admin67/menu");
      revalidatePath("/admin67");
      revalidatePath("/shop");
      revalidatePath("/");
      return { ok: true, accepting: available };
    }
    return { ok: false, error: "Could not update the dish." };
  }

  if (/not_allowed/i.test(error.message)) {
    return { ok: false, error: "Not allowed." };
  }
  return { ok: false, error: "Could not update the dish." };
}

/** Bulk availability — used by the "hide all" / "show all" buttons. */
export async function setAllDishesAvailable(
  available: boolean
): Promise<StatusResult> {
  if (!(await getAdminUser())) return { ok: false, error: "Not allowed." };

  const supabase = await createClient();

  const { error } = await supabase.rpc("set_all_dishes_availability", {
    p_available: available,
  });

  if (!error) {
    updateTag("dishes");
    revalidatePath("/admin67/menu");
    revalidatePath("/admin67");
    revalidatePath("/shop");
    revalidatePath("/");
    return { ok: true, accepting: available };
  }

  // RPC not installed yet — fall back to a direct write.
  if (error.code === "PGRST202" || /does not exist/i.test(error.message)) {
    const { error: directError } = await supabase
      .from("menu_items")
      .update({ is_available: available });
    if (!directError) {
      updateTag("dishes");
      revalidatePath("/admin67/menu");
      revalidatePath("/admin67");
      revalidatePath("/shop");
      revalidatePath("/");
      return { ok: true, accepting: available };
    }
    return { ok: false, error: "Could not update the menu." };
  }

  if (/not_allowed/i.test(error.message)) {
    return { ok: false, error: "Not allowed." };
  }
  return { ok: false, error: "Could not update the menu." };
}
