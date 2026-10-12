"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getAdminUser } from "@/lib/admin";

const STATUSES = [
  "placed",
  "preparing",
  "out_for_delivery",
  "delivered",
  "cancelled",
] as const;

export async function updateOrderStatus(
  orderId: string,
  status: string
): Promise<{ ok: boolean; error?: string }> {
  if (!(await getAdminUser())) return { ok: false, error: "Not allowed." };
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId)
  )
    return { ok: false, error: "Bad order id." };
  if (!(STATUSES as readonly string[]).includes(status))
    return { ok: false, error: "Bad status." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("orders")
    .update({ status })
    .eq("id", orderId);

  if (error) return { ok: false, error: "Update failed. Try again." };
  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  return { ok: true };
}
