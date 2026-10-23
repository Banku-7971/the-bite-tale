export type Category = {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  sort_order: number;
};

/** One purchasable extra (e.g. Extra Egg ₹10) — priced by the server, always
 * matched against the dish's DB add_ons. The browser may only choose ids. */
export type AddOn = {
  id: string;
  name: string;
  price: number;
};

export type MenuItem = {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  description: string;
  price_inr: number;
  image_url: string | null;
  is_veg: boolean;
  is_bestseller: boolean;
  is_available: boolean;
  prep_time_mins: number;
  tags: string[];
  add_ons?: AddOn[] | null;
  categories?: { name: string; slug: string } | null;
};

export function formatINR(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

/** The dish's add-ons, in a stable display order (as saved in admin). */
export function addOnsOf(item: MenuItem | null | undefined): AddOn[] {
  return item?.add_ons ?? [];
}

/** Filter + de-duplicate a cart line's add-on ids against the dish's real
 * add-ons. Anything the kitchen removed falls off the line quietly. */
export function validAddOnIds(item: MenuItem | null | undefined, ids: string[] | undefined | null): string[] {
  if (!ids || !item) return [];
  const known = new Map(addOnsOf(item).map((a) => [a.id, a]));
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of ids) {
    if (known.has(id) && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

/** Unit price = base + every kept add-on (server mirrors this exactly). */
export function unitPrice(item: MenuItem | null | undefined, ids: string[] | undefined | null): number {
  if (!item) return 0;
  const kept = validAddOnIds(item, ids);
  return item.price_inr + kept.reduce((n, id) => n + (addOnsOf(item).find((a) => a.id === id)?.price ?? 0), 0);
}

/** "Extra Egg, Extra Chicken" — comma-joined names, the same way the order
 * ticket composes them into the stored item name. */
export function addOnNames(item: MenuItem | null | undefined, ids: string[] | undefined | null): string {
  const kept = validAddOnIds(item, ids);
  const names = kept
    .map((id) => addOnsOf(item).find((a) => a.id === id)?.name)
    .filter((n): n is string => !!n);
  return names.join(", ");
}

/** Stable line key — the same add-on selection always maps to one cart line. */
export function lineKey(id: string, addOnIds: string[] | undefined | null): string {
  const cleaned = (addOnIds ?? []).filter(Boolean).sort();
  return cleaned.length ? `${id}|${cleaned.join("+")}` : id;
}
