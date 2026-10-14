-- The Bite Tale — DISTANCE DELIVERY (run in Supabase SQL Editor)
-- Adds per-order distance/fee + zone pricing settings. Safe to re-run.

alter table public.orders
  add column if not exists distance_km numeric;
alter table public.orders
  add column if not exists delivery_fee int not null default 0;

-- Pricing model: base fee covers the first `delivery_base_km` km from the
-- kitchen; beyond that `delivery_per_km` per started km. Orders past
-- `delivery_max_km` are refused (0 = no limit).
-- Kitchen pin: Haritaki Bagan (22.5854, 88.3727) — fix in Admin → Settings
-- if the pin is off (Google Maps → right-click kitchen → copy numbers).
insert into public.site_settings (key, value) values
  ('kitchen_lat', '22.5854'),
  ('kitchen_lng', '88.3727'),
  ('delivery_base_km', '2'),
  ('delivery_per_km', '8'),
  ('delivery_max_km', '12')
on conflict (key) do nothing;
