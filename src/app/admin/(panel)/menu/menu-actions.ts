"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getAdminUser } from "@/lib/admin";

const PHOTO_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const BUCKET = "dish-photos";

export type DishResult = { ok: boolean; error?: string };

function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function parseTags(raw: string): string[] {
  return raw
    .split(",")
    .map((t) => t.trim().replace(/[^a-zA-Z0-9 &+-]/g, "").slice(0, 24))
    .filter(Boolean)
    .slice(0, 6);
}

function pathFromPublicUrl(url: string | null): string | null {
  if (!url) return null;
  const i = url.indexOf(`${BUCKET}/`);
  return i === -1 ? null : url.slice(i + BUCKET.length + 1);
}

async function uploadPhoto(
  supabase: Awaited<ReturnType<typeof createClient>>,
  file: File
): Promise<string> {
  const ext = PHOTO_TYPES[file.type];
  if (!ext) throw new Error("Photo must be JPG, PNG or WebP.");
  if (file.size > MAX_PHOTO_BYTES) throw new Error("Photo must be under 2MB.");
  const path = `dishes/${randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error("Photo upload failed.");
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export async function saveDish(formData: FormData): Promise<DishResult> {
  if (!(await getAdminUser())) return { ok: false, error: "Not allowed." };

  const id = String(formData.get("id") ?? "").trim() || null;
  const name = String(formData.get("name") ?? "").trim().slice(0, 80);
  const price = Number(formData.get("price"));
  const description = String(formData.get("description") ?? "").trim().slice(0, 500);
  const category_id = String(formData.get("category_id") ?? "").trim() || null;
  const is_veg = formData.get("is_veg") === "on";
  const is_bestseller = formData.get("is_bestseller") === "on";
  const is_available = formData.get("is_available") !== "off";
  const tags = parseTags(String(formData.get("tags") ?? ""));
  const photo = formData.get("photo");

  if (name.length < 2) return { ok: false, error: "Dish name too short." };
  if (!Number.isInteger(price) || price < 1 || price > 5000)
    return { ok: false, error: "Price must be ₹1–₹5,000." };
  if (!category_id) return { ok: false, error: "Pick a category." };

  const supabase = await createClient();

  // Category must really exist.
  const { data: cat } = await supabase
    .from("categories")
    .select("id")
    .eq("id", category_id)
    .maybeSingle();
  if (!cat) return { ok: false, error: "Unknown category." };

  try {
    let image_url: string | undefined;
    if (photo instanceof File && photo.size > 0) {
      image_url = await uploadPhoto(supabase, photo);
    }

    if (id) {
      // UPDATE — keep existing slug + photo unless replaced.
      const { data: cur } = await supabase
        .from("menu_items")
        .select("id,image_url")
        .eq("id", id)
        .maybeSingle();
      if (!cur) return { ok: false, error: "Dish not found." };

      const patch: Record<string, unknown> = {
        name,
        price_inr: price,
        description,
        category_id,
        is_veg,
        is_bestseller,
        is_available,
        tags,
        ...(image_url ? { image_url } : {}),
      };
      const { error } = await supabase.from("menu_items").update(patch).eq("id", id);
      if (error) return { ok: false, error: "Save failed. Try again." };

      if (image_url) {
        const old = pathFromPublicUrl(cur.image_url);
        if (old) await supabase.storage.from(BUCKET).remove([old]).catch(() => {});
      }
    } else {
      // INSERT — unique slug.
      const base = slugify(name) || "dish";
      let slug = base;
      for (let i = 0; i < 5; i++) {
        const { data } = await supabase
          .from("menu_items")
          .select("id")
          .eq("slug", slug)
          .maybeSingle();
        if (!data) break;
        slug = `${base}-${Math.floor(1000 + Math.random() * 9000)}`;
      }
      const { error } = await supabase.from("menu_items").insert({
        category_id,
        name,
        slug,
        description,
        price_inr: price,
        image_url: image_url ?? null,
        is_veg,
        is_bestseller,
        is_available,
        tags,
      });
      if (error) return { ok: false, error: "Save failed. Try again." };
    }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Save failed." };
  }

  revalidatePath("/admin/menu");
  revalidatePath("/shop");
  revalidatePath("/");
  return { ok: true };
}

export async function toggleAvailable(
  id: string,
  available: boolean
): Promise<DishResult> {
  if (!(await getAdminUser())) return { ok: false, error: "Not allowed." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("menu_items")
    .update({ is_available: available })
    .eq("id", id);
  if (error) return { ok: false, error: "Update failed." };
  revalidatePath("/admin/menu");
  revalidatePath("/shop");
  revalidatePath("/");
  return { ok: true };
}

export async function deleteDish(id: string): Promise<DishResult> {
  if (!(await getAdminUser())) return { ok: false, error: "Not allowed." };
  const supabase = await createClient();
  const { data: cur } = await supabase
    .from("menu_items")
    .select("id,image_url")
    .eq("id", id)
    .maybeSingle();
  if (!cur) return { ok: false, error: "Dish not found." };

  const { error } = await supabase.from("menu_items").delete().eq("id", id);
  if (error) return { ok: false, error: "Delete failed." };

  const old = pathFromPublicUrl(cur.image_url);
  if (old) await supabase.storage.from(BUCKET).remove([old]).catch(() => {});
  revalidatePath("/admin/menu");
  revalidatePath("/shop");
  revalidatePath("/");
  return { ok: true };
}
