import type { AddOn, Category, MenuItem } from "./dishes";

/**
 * Dish art + a static mirror of the flyer menu.
 *
 * Every dish photo ships with the app in `public/dishes/<slug>.webp` (AI shot
 * in the house style: pure-black backdrop, warm rim light, steam). A dish uses
 * its Supabase Storage photo when the admin has uploaded one; otherwise it
 * falls back to the bundled art. The fallback menu means the storefront still
 * shows the real dishes, photos and prices even when the database is
 * unreachable or has not been seeded yet — it is never an empty grid.
 */

const BOWL_ADDONS: AddOn[] = [
  { id: "extra-egg", name: "Extra Egg", price: 10 },
  { id: "extra-chicken", name: "Extra Chicken", price: 20 },
];

/** Slug → has a bundled photo in /public/dishes. */
const DISH_ART = new Set([
  "veg-loaded-bowl",
  "soya-egg-bowl",
  "egg-paneer-bowl",
  "egg-chicken-bowl",
  "veg-forest-sandwich",
  "exotic-french-omelette-sandwich",
  "egg-royale-sandwich",
  "chicken-ember-sandwich",
  "special-french-omelette-creamy-chicken",
  "white-sauce-veg-pasta",
  "white-sauce-nonveg-pasta",
  "red-sauce-veg-pasta",
  "red-sauce-nonveg-pasta",
  "veg-loaded-maggie",
  "korean-spicy-chili-garlic-maggie-veg",
  "korean-spicy-chili-garlic-maggie-chicken",
]);

/**
 * Shots still on the generation list. They are NOT in the map above, so a dish
 * without one keeps the drawn `dish-art` placeholder instead of a broken image.
 * Delete a slug here and add it to DISH_ART once the .webp lands on disk.
 */
const DISH_ART_PENDING = new Set([
  "white-sauce-nonveg-pasta",
  "red-sauce-veg-pasta",
  "red-sauce-nonveg-pasta",
  "veg-loaded-maggie",
  "korean-spicy-chili-garlic-maggie-veg",
  "korean-spicy-chili-garlic-maggie-chicken",
]);

/** Slug → has a bundled category photo in /public/categories. Empty for now. */
const CATEGORY_ART = new Set<string>();

export function dishArt(slug: string): string {
  return `/dishes/${slug}.webp`;
}

export function categoryArt(slug: string): string {
  return `/categories/${slug}.webp`;
}

/** The image a dish should render: uploaded photo first, bundled art second. */
export function dishPhoto(
  item: Pick<MenuItem, "slug" | "image_url"> | null | undefined
): string | null {
  if (!item) return null;
  if (item.image_url) return item.image_url;
  if (DISH_ART_PENDING.has(item.slug)) return null;
  return DISH_ART.has(item.slug) ? dishArt(item.slug) : null;
}

export function categoryPhoto(
  cat: Pick<Category, "slug" | "image_url"> | null | undefined
): string | null {
  if (!cat) return null;
  if (cat.image_url) return cat.image_url;
  // No category photos yet — the drawn `dish-art` backdrop stays.
  return CATEGORY_ART.has(cat.slug) ? categoryArt(cat.slug) : null;
}

// ── Static mirror of supabase/real-menu.sql ──────────────────────────────────
// Keep names, prices and copy identical to the SQL. Used only as a fallback.

export const FALLBACK_CATEGORIES: Category[] = [
  { id: "cat-bowls", name: "The Healthy Bowls", slug: "bowls", image_url: null, sort_order: 1 },
  { id: "cat-sandwich", name: "Sandwich & Soul", slug: "sandwich", image_url: null, sort_order: 2 },
  { id: "cat-pasta", name: "Pasta Affair", slug: "pasta", image_url: null, sort_order: 3 },
  { id: "cat-maggie", name: "Maggie Mania", slug: "maggie", image_url: null, sort_order: 4 },
];

type FallbackDish = {
  name: string;
  slug: string;
  cat: string;
  description: string;
  price_inr: number;
  is_veg: boolean;
  is_bestseller: boolean;
  prep_time_mins: number;
  tags: string[];
};

const FALLBACK_ROWS: FallbackDish[] = [
  {
    name: "Veg Loaded Bowl",
    slug: "veg-loaded-bowl",
    cat: "bowls",
    description: "Crunchy garden veg over a wholesome base.",
    price_inr: 50,
    is_veg: true,
    is_bestseller: false,
    prep_time_mins: 12,
    tags: ["protein", "healthy"],
  },
  {
    name: "Soya Egg Bowl",
    slug: "soya-egg-bowl",
    cat: "bowls",
    description: "Soya chunks + egg, protein-heavy and filling.",
    price_inr: 60,
    is_veg: false,
    is_bestseller: false,
    prep_time_mins: 12,
    tags: ["protein"],
  },
  {
    name: "Egg Paneer Bowl",
    slug: "egg-paneer-bowl",
    cat: "bowls",
    description: "Double protein — egg and soft paneer in one bowl.",
    price_inr: 90,
    is_veg: false,
    is_bestseller: false,
    prep_time_mins: 15,
    tags: ["protein"],
  },
  {
    name: "Egg Chicken Bowl",
    slug: "egg-chicken-bowl",
    cat: "bowls",
    description: "The full house — chicken + egg, maximum fuel.",
    price_inr: 120,
    is_veg: false,
    is_bestseller: true,
    prep_time_mins: 15,
    tags: ["protein"],
  },
  {
    name: "Veg Forest Sandwich",
    slug: "veg-forest-sandwich",
    cat: "sandwich",
    description: "Garden-fresh veg, grilled golden. Simple and crunchy.",
    price_inr: 50,
    is_veg: true,
    is_bestseller: false,
    prep_time_mins: 10,
    tags: ["grilled"],
  },
  {
    name: "Exotic French Omelette Sandwich",
    slug: "exotic-french-omelette-sandwich",
    cat: "sandwich",
    description: "Fluffy French omelette with an exotic veg touch, pressed hot.",
    price_inr: 70,
    is_veg: false,
    is_bestseller: false,
    prep_time_mins: 12,
    tags: ["grilled"],
  },
  {
    name: "Egg Royale Sandwich (boiled)",
    slug: "egg-royale-sandwich",
    cat: "sandwich",
    description: "Classic boiled-egg sandwich, creamy and comforting.",
    price_inr: 60,
    is_veg: false,
    is_bestseller: false,
    prep_time_mins: 10,
    tags: ["grilled"],
  },
  {
    name: "Chicken Ember Sandwich",
    slug: "chicken-ember-sandwich",
    cat: "sandwich",
    description: "Smoky chicken, bold spices, grilled crisp.",
    price_inr: 120,
    is_veg: false,
    is_bestseller: true,
    prep_time_mins: 15,
    tags: ["grilled", "spicy"],
  },
  {
    name: "Special French Omelette Creamy Chicken Delight Sandwich",
    slug: "special-french-omelette-creamy-chicken",
    cat: "sandwich",
    description: "Our signature — creamy French omelette loaded with chicken.",
    price_inr: 175,
    is_veg: false,
    is_bestseller: true,
    prep_time_mins: 15,
    tags: ["grilled", "signature"],
  },
  {
    name: "White Sauce Veg Pasta",
    slug: "white-sauce-veg-pasta",
    cat: "pasta",
    description: "Silky white sauce, crunchy veg, pure comfort.",
    price_inr: 120,
    is_veg: true,
    is_bestseller: false,
    prep_time_mins: 15,
    tags: ["creamy"],
  },
  {
    name: "White Sauce Non-Veg Pasta",
    slug: "white-sauce-nonveg-pasta",
    cat: "pasta",
    description: "Creamy white sauce with juicy chicken pieces.",
    price_inr: 150,
    is_veg: false,
    is_bestseller: true,
    prep_time_mins: 15,
    tags: ["creamy"],
  },
  {
    name: "Red Sauce Veg Pasta",
    slug: "red-sauce-veg-pasta",
    cat: "pasta",
    description: "Tangy tomato, herbs, garden veg. Full flavour.",
    price_inr: 120,
    is_veg: true,
    is_bestseller: false,
    prep_time_mins: 15,
    tags: ["spicy"],
  },
  {
    name: "Red Sauce Non-Veg Pasta",
    slug: "red-sauce-nonveg-pasta",
    cat: "pasta",
    description: "Fiery red sauce tossed with chicken. Desi-Italian fix.",
    price_inr: 150,
    is_veg: false,
    is_bestseller: false,
    prep_time_mins: 15,
    tags: ["spicy"],
  },
  {
    name: "Veg Loaded Maggie",
    slug: "veg-loaded-maggie",
    cat: "maggie",
    description: "Everyone's 2 AM friend, loaded with veg and masala.",
    price_inr: 50,
    is_veg: true,
    is_bestseller: false,
    prep_time_mins: 10,
    tags: ["comfort"],
  },
  {
    name: "Korean Spicy Chili Garlic Maggie - Veg",
    slug: "korean-spicy-chili-garlic-maggie-veg",
    cat: "maggie",
    description: "Sweet-heat Korean glaze, garlic crunch, veg.",
    price_inr: 55,
    is_veg: true,
    is_bestseller: false,
    prep_time_mins: 12,
    tags: ["spicy", "korean"],
  },
  {
    name: "Korean Spicy Chili Garlic Maggie - Chicken",
    slug: "korean-spicy-chili-garlic-maggie-chicken",
    cat: "maggie",
    description: "Sweet-heat Korean glaze with chicken. Dangerously good.",
    price_inr: 70,
    is_veg: false,
    is_bestseller: true,
    prep_time_mins: 12,
    tags: ["spicy", "korean"],
  },
];

const CATEGORY_BY_SLUG = new Map(FALLBACK_CATEGORIES.map((c) => [c.slug, c]));

export const FALLBACK_DISHES: MenuItem[] = FALLBACK_ROWS.map((row) => {
  const cat = CATEGORY_BY_SLUG.get(row.cat) ?? null;
  return {
    id: `local-${row.slug}`,
    category_id: cat?.id ?? null,
    name: row.name,
    slug: row.slug,
    description: row.description,
    price_inr: row.price_inr,
    image_url: null,
    is_veg: row.is_veg,
    is_bestseller: row.is_bestseller,
    is_available: true,
    prep_time_mins: row.prep_time_mins,
    tags: row.tags,
    add_ons: row.cat === "bowls" ? BOWL_ADDONS : null,
    categories: cat ? { name: cat.name, slug: cat.slug } : null,
  };
});

export const FALLBACK_BESTSELLERS: MenuItem[] = FALLBACK_DISHES.filter(
  (d) => d.is_bestseller
);

export function fallbackDishBySlug(slug: string): MenuItem | null {
  return FALLBACK_DISHES.find((d) => d.slug === slug) ?? null;
}
