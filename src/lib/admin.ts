import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { User } from "@supabase/supabase-js";

const getSessionUser = cache(async (): Promise<User | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

async function isAdmin(userId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("admin_users")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();
  return !!data;
}

export async function getAdminUser(): Promise<User | null> {
  const user = await getSessionUser();
  if (!user) return null;
  return (await isAdmin(user.id)) ? user : null;
}

export async function requireAdminPage(): Promise<User> {
  const user = await getSessionUser();
  if (!user) redirect("/admin67/login");
  if (!(await isAdmin(user.id))) notFound();
  return user;
}
