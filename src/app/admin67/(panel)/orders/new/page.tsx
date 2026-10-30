import ManualOrderClient from "./ManualOrderClient";
import { createClient } from "@/lib/supabase/server";
import type { MenuItem } from "@/lib/dishes";

export const metadata = { title: "New manual order â€” Admin" };

export default async function ManualOrderPage() {
  const supabase = await createClient();
  const [{ data: items }, { data: cats }] = await Promise.all([
    supabase.from("menu_items").select("*, categories(name,slug)").order("name").limit(300),
    supabase.from("categories").select("*").order("sort_order"),
  ]);

  return (
    <div>
      <h1 className="font-display text-3xl font-black">Manual order</h1>
      <p className="mt-1 text-sm text-sand/85">
        Phone or walk-in order? Punch it in here â€” the bill opens automatically.
      </p>
      <div className="mt-6">
        <ManualOrderClient items={(items ?? []) as MenuItem[]} cats={cats ?? []} />
      </div>
    </div>
  );
}
