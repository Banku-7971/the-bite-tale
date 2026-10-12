-- The Bite Tale — ADMIN migration (run AFTER supabase/schema.sql)
-- Supabase Dashboard → SQL Editor → New Query → Paste → Run.
--
-- AFTER running this, promote yourself (template at the bottom):
--   1. Authentication → Add user → email + password → tick Auto Confirm User → Save
--   2. Run the promote query at the bottom with your email.

-- ── Tags column for dishes ───────────────────────────────
alter table public.menu_items
  add column if not exists tags text[] not null default '{}';

-- ── Admin registry ──────────────────────────────────────
-- Only users listed here can see orders / manage the menu.
-- No app code can add rows here (no insert policy) → no privilege escalation.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

-- Admins can read their own row (needed for the membership check).
drop policy if exists "read own admin row" on public.admin_users;
create policy "read own admin row"
  on public.admin_users for select to authenticated
  using (auth.uid() = user_id);

-- ── Admin check helper ──────────────────────────────────
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

-- ── Orders: admins can read + update status ─────────────
drop policy if exists "admin read orders" on public.orders;
create policy "admin read orders"
  on public.orders for select to authenticated
  using (public.is_admin());

drop policy if exists "admin update orders" on public.orders;
create policy "admin update orders"
  on public.orders for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admin read order items" on public.order_items;
create policy "admin read order items"
  on public.order_items for select to authenticated
  using (public.is_admin());

-- ── Menu: admins can create / edit / delete ─────────────
drop policy if exists "admin insert menu" on public.menu_items;
create policy "admin insert menu"
  on public.menu_items for insert to authenticated
  with check (public.is_admin());

drop policy if exists "admin update menu" on public.menu_items;
create policy "admin update menu"
  on public.menu_items for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admin delete menu" on public.menu_items;
create policy "admin delete menu"
  on public.menu_items for delete to authenticated
  using (public.is_admin());

drop policy if exists "admin insert categories" on public.categories;
create policy "admin insert categories"
  on public.categories for insert to authenticated
  with check (public.is_admin());

-- ── Dish photo storage ──────────────────────────────────
insert into storage.buckets (id, name, public)
values ('dish-photos', 'dish-photos', true)
on conflict (id) do update set public = true;

drop policy if exists "public read dish photos" on storage.objects;
create policy "public read dish photos"
  on storage.objects for select
  using (bucket_id = 'dish-photos');

drop policy if exists "admin upload dish photos" on storage.objects;
create policy "admin upload dish photos"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'dish-photos' and public.is_admin());

drop policy if exists "admin replace dish photos" on storage.objects;
create policy "admin replace dish photos"
  on storage.objects for update to authenticated
  using (bucket_id = 'dish-photos' and public.is_admin())
  with check (bucket_id = 'dish-photos' and public.is_admin());

drop policy if exists "admin delete dish photos" on storage.objects;
create policy "admin delete dish photos"
  on storage.objects for delete to authenticated
  using (bucket_id = 'dish-photos' and public.is_admin());

-- ── PROMOTE YOURSELF (run after creating the Auth user) ─
-- Replace you@example.com with the login email, then Run.
-- insert into public.admin_users (user_id)
-- select id from auth.users where email = 'you@example.com'
-- on conflict do nothing;
