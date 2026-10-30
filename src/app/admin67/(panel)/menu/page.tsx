import MenuClient from "./MenuClient";
import { createClient } from "@/lib/supabase/server";
import type { MenuItem } from "@/lib/dishes";
import { listModifierGroups } from "../modifiers/actions";

export const metadata = { title: "Menu â€” Admin" };

export default async function AdminMenuPage() {
  const supabase = await createClient();
  const [{ data: items }, { data: cats }, { groups }] = await Promise.all([
    supabase.from("menu_items").select("*").order("created_at", { ascending: false }).limit(200),
    supabase.from("categories").select("*").order("sort_order"),
    listModifierGroups(),
  ]);

  return (
    <div>
      <h1 className="font-display text-3xl font-black">Menu</h1>
      <p className="mt-1 text-sm text-sand/85">
        Add dishes with photos, prices and tags. Link modifier groups (spice,
        sides, toppings) on the edit form. Changes go live on the site instantly.
      </p>
      <div className="mt-6">
        <MenuClient
          items={(items ?? []) as MenuItem[]}
          cats={cats ?? []}
          modifierGroups={groups ?? []}
        />
      </div>
    </div>
  );
}
