-- The Bite Tale — SITE SETTINGS (run in Supabase SQL Editor)
-- Powers the Admin → Settings panel. Safe to re-run.

create table if not exists public.site_settings (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

-- Everyone can read settings (the site needs phone/hours/fees).
drop policy if exists "public read settings" on public.site_settings;
create policy "public read settings"
  on public.site_settings for select
  using (true);

-- Only admins can write (no insert/update/delete for anyone else).
drop policy if exists "admin write settings" on public.site_settings;
create policy "admin write settings"
  on public.site_settings for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Defaults (only fill missing keys — never overwrites your edits).
insert into public.site_settings (key, value) values
  ('phone', '+91 98765 43210'),
  ('address', '23/A Haritaki Bagan Lane, Kolkata 700006'),
  ('hours', 'Open daily · 11 AM – 11 PM'),
  ('fssai', '[ADD YOUR NUMBER]'),
  ('delivery_fee', '29'),
  ('free_delivery_at', '499'),
  ('announcement', '')
on conflict (key) do nothing;
