export type Category = {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  sort_order: number;
};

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

export function addOnsOf(item: MenuItem | null | undefined): AddOn[] {
  return item?.add_ons ?? [];
}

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

export function unitPrice(item: MenuItem | null | undefined, ids: string[] | undefined | null): number {
  if (!item) return 0;
  const kept = validAddOnIds(item, ids);
  return item.price_inr + kept.reduce((n, id) => n + (addOnsOf(item).find((a) => a.id === id)?.price ?? 0), 0);
}

export function addOnNames(item: MenuItem | null | undefined, ids: string[] | undefined | null): string {
  const kept = validAddOnIds(item, ids);
  const names = kept
    .map((id) => addOnsOf(item).find((a) => a.id === id)?.name)
    .filter((n): n is string => !!n);
  return names.join(", ");
}

export function lineKey(id: string, addOnIds: string[] | undefined | null): string {
  const cleaned = (addOnIds ?? []).filter(Boolean).sort();
  return cleaned.length ? `${id}|${cleaned.join("+")}` : id;
}
