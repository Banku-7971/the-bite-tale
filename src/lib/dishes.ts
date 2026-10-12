export type Category = {
  id: string;
  name: string;
  slug: string;
  image_url: string | null;
  sort_order: number;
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
  categories?: { name: string; slug: string } | null;
};

export function formatINR(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}
