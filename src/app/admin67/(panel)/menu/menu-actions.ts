"use server";

import { randomUUID } from "crypto";
import { revalidatePath, updateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getAdminUser } from "@/lib/admin";

const PHOTO_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const BUCKET = "dish-photos";
const MENU_TAG = "dishes";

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

/** Admin add-on syntax: one per line — "Extra Egg | 10". Parsed on the
 * server into JSON; ids derive from the name so re-saves keep stable ids
 * (existing carts/map keys stay valid across edits). */
type AddOnRow = { id: string; name: string; price: number };
type AddOnParse =
  | { ok: true; addons: AddOnRow[] | null }
  | { ok: false; error: string };

function parseAddOns(raw: string): AddOnParse {
  const lines = raw
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (lines.length === 0) return { ok: true, addons: null };

  const byId = new Map<string, AddOnRow>();
  for (const line of lines) {
    const at = line.lastIndexOf("|");
    if (at === -1) {
      return {
        ok: false,
        error: "Add-ons must be one per line as: Name | price.",
      };
    }
    const name = line.slice(0, at).trim().slice(0, 40);
    const digits = line.slice(at + 1).replace(/[₹,\s]/g, "");
    if (name.length < 2) {
      return { ok: false, error: "Add-on names need at least 2 characters." };
    }
    if (!/^[0-9]+$/.test(digits)) {
      return { ok: false, error: `"${name}" needs a plain number price (e.g. 10).` };
    }
    const price = Number(digits);
    if (price > 500) {
      return { ok: false, error: `"${name}" — price can be ₹0–₹500.` };
    }
    const id = slugify(name).slice(0, 40);
    if (!id) {
      return { ok: false, error: `Add-on "${name}" needs a letter or number.` };
    }
    byId.set(id, { id, name, price });
  }
  if (byId.size > 6) {
    return { ok: false, error: "Keep it to 6 add-ons per dish." };
  }
  return { ok: true, addons: [...byId.values()] };
}

function pathFromPublicUrl(url: string | null): string | null {
  if (!url) return null;
  const i = url.indexOf(`${BUCKET}/`);
  return i === -1 ? null : url.slice(i + BUCKET.length + 1);
}

/**
 * Detect the real image type from its magic bytes.
 * The browser-supplied MIME type is attacker-controlled, so the bytes are
 * the only trustworthy signal — and they decide the Content-Type the file
 * is served with.
 */
function sniffImageType(bytes: Uint8Array): "jpg" | "png" | "webp" | null {
  if (bytes.length < 12) return null;
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  )
    return "png";
  // WEBP: "RIFF" ???? "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  )
    return "webp";
  return null;
}

async function uploadPhoto(
  supabase: Awaited<ReturnType<typeof createClient>>,
  file: File
): Promise<string> {
  const declared = PHOTO_TYPES[file.type];
  if (!declared) throw new Error("Photo must be JPG, PNG or WebP.");
  if (file.size > MAX_PHOTO_BYTES) throw new Error("Photo must be under 2MB.");

  const buffer = await file.arrayBuffer();
  if (buffer.byteLength > MAX_PHOTO_BYTES)
    throw new Error("Photo must be under 2MB.");

  const sniffed = sniffImageType(new Uint8Array(buffer));
  if (!sniffed) throw new Error("That file is not a valid JPG, PNG or WebP.");
  if (sniffed !== declared)
    throw new Error("That file's contents do not match its file type.");

  const path = `dishes/${randomUUID()}.${sniffed}`;
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, buffer, {
      contentType: `image/${sniffed === "jpg" ? "jpeg" : sniffed}`,
      upsert: false,
      cacheControl: "31536000",
    });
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
  const addOnField = String(formData.get("addons") ?? "");
  const addOns = parseAddOns(addOnField);
  if (!addOns.ok) return { ok: false, error: addOns.error };
  const modifierGroupIdsRaw = String(formData.get("modifier_group_ids") ?? "").trim();
  const modifierGroupIds = modifierGroupIdsRaw ? modifierGroupIdsRaw.split(",").filter(Boolean) : [];
  const photo = formData.get("photo");

  if (name.length < 2) return { ok: false, error: "Dish name too short." };
  if (!Number.isInteger(price) || price < 1 || price > 5000)
    return { ok: false, error: "Price must be ₹1–₹5,000." };
  if (!category_id) return { ok: false, error: "Pick a category." };

  const supabase = await createClient();

  let dishIdForMods: string | null = null;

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
        add_ons: addOns.addons,
        ...(image_url ? { image_url } : {}),
      };
      const { error } = await supabase.from("menu_items").update(patch).eq("id", id);
      if (error) return { ok: false, error: "Save failed. Try again." };

      if (image_url) {
        const old = pathFromPublicUrl(cur.image_url);
        if (old) await supabase.storage.from(BUCKET).remove([old]).catch(() => {});
      }

      // Dish id is known for updates.
      dishIdForMods = id;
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
      const { data: inserted, error } = await supabase
        .from("menu_items")
        .insert({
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
          add_ons: addOns.addons,
        })
        .select("id")
        .maybeSingle();
      if (error || !inserted) return { ok: false, error: "Save failed. Try again." };

      dishIdForMods = inserted.id;
    }

    // Link modifier groups to this dish (replace all).
    if (dishIdForMods) {
      await supabase
        .from("menu_item_modifier_groups")
        .delete()
        .eq("menu_item_id", dishIdForMods);
      if (modifierGroupIds.length > 0) {
        const rows = modifierGroupIds.map((gid) => ({
          menu_item_id: dishIdForMods,
          modifier_group_id: gid,
        }));
        const { error: modError } = await supabase
          .from("menu_item_modifier_groups")
          .insert(rows);
        if (modError) return { ok: false, error: "Modifier link failed." };
      }
    }

  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Save failed." };
  }

  // Expire every cached menu read immediately (shop, dish pages, sitemap).
  updateTag(MENU_TAG);
  revalidatePath("/admin67/menu");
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
  updateTag(MENU_TAG);
  revalidatePath("/admin67/menu");
  revalidatePath("/shop");
  revalidatePath("/");
  return { ok: true };
}
