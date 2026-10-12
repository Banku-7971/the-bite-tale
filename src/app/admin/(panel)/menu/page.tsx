import MenuClient from "./MenuClient";
import { createClient } from "@/lib/supabase/server";
import type { MenuItem } from "@/lib/dishes";

export const metadata = { title: "Menu — Admin" };

export default async function AdminMenuPage() {
  const supabase = await createClient();
  const [{ data: items }, { data: cats }] = await Promise.all([
    supabase.from("menu_items").select("*").order("created_at", { ascending: false }).limit(200),
    supabase.from("categories").select("*").order("sort_order"),
  ]);

  return (
    <div>
      <h1 className="font-display text-3xl font-black">Menu</h1>
      <p className="mt-1 text-sm text-sand/60">
        Add dishes with photos, prices and tags. Changes go live on the site instantly.
      </p>
      <div className="mt-6">
        <MenuClient items={(items ?? []) as MenuItem[]} cats={cats ?? []} />
      </div>
    </div>
  );
}
