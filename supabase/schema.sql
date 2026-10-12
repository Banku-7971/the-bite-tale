-- The Bite Tale — Supabase schema (secure, RLS on)
-- Run this in Supabase Dashboard → SQL Editor → New Query → Paste → Run.

-- ── Tables ──────────────────────────────────────────────
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  image_url text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null unique,
  description text not null default '',
  price_inr int not null check (price_inr > 0),
  image_url text,
  is_veg boolean not null default false,
  is_bestseller boolean not null default false,
  is_available boolean not null default true,
  prep_time_mins int not null default 25,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null check (char_length(customer_name) between 2 and 80),
  customer_phone text not null check (customer_phone ~ '^[6-9][0-9]{9}$'),
  address text not null check (char_length(address) between 10 and 500),
  total_inr int not null check (total_inr > 0),
  payment_method text not null default 'cod' check (payment_method in ('cod','upi')),
  status text not null default 'placed' check (status in ('placed','preparing','out_for_delivery','delivered','cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  menu_item_id uuid references public.menu_items(id) on delete set null,
  item_name text not null,
  qty int not null check (qty between 1 and 20),
  unit_price_inr int not null check (unit_price_inr > 0),
  created_at timestamptz not null default now()
);

-- ── Row Level Security ──────────────────────────────────
alter table public.categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Public menu: anyone can read available data
drop policy if exists "public read categories" on public.categories;
create policy "public read categories"
  on public.categories for select to anon, authenticated using (true);

drop policy if exists "public read menu" on public.menu_items;
create policy "public read menu"
  on public.menu_items for select to anon, authenticated using (is_available = true);

-- Ordering: anyone can place an order (insert only — no reading others' orders)
drop policy if exists "anon insert orders" on public.orders;
create policy "anon insert orders"
  on public.orders for insert to anon, authenticated with check (true);

drop policy if exists "anon insert order items" on public.order_items;
create policy "anon insert order items"
  on public.order_items for insert to anon, authenticated with check (true);

-- ── Seed: categories ────────────────────────────────────
insert into public.categories (name, slug, sort_order) values
  ('Biryani', 'biryani', 1),
  ('Rolls & Wraps', 'rolls', 2),
  ('Chinese', 'chinese', 3),
  ('Kebabs & Tandoor', 'kebabs', 4),
  ('Desserts', 'desserts', 5),
  ('Beverages', 'beverages', 6)
on conflict (slug) do nothing;

-- ── Seed: menu ──────────────────────────────────────────
-- (category ids looked up by slug so re-runs are safe)
with c as (select slug, id from public.categories)
insert into public.menu_items (category_id, name, slug, description, price_inr, is_veg, is_bestseller, prep_time_mins) values
  ((select id from c where slug='biryani'), 'Kolkata Chicken Biryani', 'kolkata-chicken-biryani', 'Aloo + chicken, fragrant seer rice, served with raita. The city classic.', 249, false, true, 30),
  ((select id from c where slug='biryani'), 'Mutton Biryani (Spl)', 'mutton-biryani-spl', 'Slow-cooked mutton, big aloo, kewra-kissed rice. Weekend hero.', 379, false, true, 35),
  ((select id from c where slug='biryani'), 'Veg Biryani + Raita', 'veg-biryani', 'Seasonal veg, saffron milk, crispy onions. Light but festive.', 199, true, false, 25),
  ((select id from c where slug='rolls'), 'Chicken Tikka Roll', 'chicken-tikka-roll', 'Flaky laccha paratha, smoky tikka, mint mayo, onion crunch.', 149, false, true, 15),
  ((select id from c where slug='rolls'), 'Paneer Malai Roll', 'paneer-malai-roll', 'Creamy malai paneer, peppers, soft rumali-style wrap.', 139, true, false, 15),
  ((select id from c where slug='rolls'), 'Double Egg Chicken Roll', 'double-egg-chicken-roll', 'Park Street style — double egg layer, juicy chicken filling.', 129, false, false, 12),
  ((select id from c where slug='chinese'), 'Hakka Noodles (Veg/Chicken)', 'hakka-noodles', 'Wok-tossed, smoky, with burnt garlic. Desi-Chinese comfort.', 149, true, false, 15),
  ((select id from c where slug='chinese'), 'Chilli Chicken Dry', 'chilli-chicken-dry', 'Crisp-fried, tossed in peppers + soy-chilli glaze.', 229, false, true, 20),
  ((select id from c where slug='chinese'), 'Veg Fried Rice + Manchurian', 'fried-rice-manchurian', 'Classic combo bowl, spring onion, extra wok hei.', 179, true, false, 18),
  ((select id from c where slug='kebabs'), 'Chicken Malai Kebab (6 pc)', 'chicken-malai-kebab', 'Char-grilled, creamy, served with green chutney.', 249, false, false, 20),
  ((select id from c where slug='kebabs'), 'Tandoori Wings (8 pc)', 'tandoori-wings', 'Overnight marinade, coal-kissed edges.', 219, false, false, 20),
  ((select id from c where slug='desserts'), 'Baked Rasgulla Cheesecake', 'rasgulla-cheesecake', 'Kolkata meets New York — baked cheesecake with rasgulla heart.', 179, true, true, 10),
  ((select id from c where slug='desserts'), 'Chocolate Sondesh Box (6 pc)', 'choc-sondesh', 'Dark chocolate + kacha sondesh fusion. Gifting favourite.', 199, true, false, 10),
  ((select id from c where slug='beverages'), 'Kesar Badam Milk', 'kesar-badam-milk', 'Slow-simmered, served chilled or warm.', 99, true, false, 5),
  ((select id from c where slug='beverages'), 'Masala Shikanji Cooler', 'masala-shikanji', 'Nimbu, roasted masala, mint. Cuts the spice right.', 79, true, false, 5)
on conflict (slug) do nothing;
