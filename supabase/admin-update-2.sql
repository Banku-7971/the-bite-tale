-- The Bite Tale — ADMIN FIX PACK (run in Supabase SQL Editor)
-- Safe to re-run. Fixes: editing hidden dishes + bot rate-limit helper.

-- ── 1. Tags column (in case the first migration was only partly applied)
alter table public.menu_items
  add column if not exists tags text[] not null default '{}';

-- ── 2. THE MENU-EDIT FIX ──────────────────────────────────
-- The public menu policy only shows AVAILABLE dishes, so admins could not
-- even read (and therefore not edit) hidden dishes. This adds full read
-- access for admins.
drop policy if exists "admin read menu" on public.menu_items;
create policy "admin read menu"
  on public.menu_items for select to authenticated
  using (public.is_admin());

-- ── 3. Dish photo bucket (idempotent, in case it was missed) ─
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

-- ── 4. Bot rate-limit helper ──────────────────────────────
-- Lets the checkout server action count recent orders per phone WITHOUT
-- opening order reads to the public. Returns a bare number only.
create or replace function public.recent_order_count(p_phone text)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::int from public.orders
  where customer_phone = p_phone
    and created_at > now() - interval '1 hour';
$$;

grant execute on function public.recent_order_count(text) to anon, authenticated;
