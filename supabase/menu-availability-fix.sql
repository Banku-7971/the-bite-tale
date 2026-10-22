-- The Bite Tale — MENU AVAILABILITY FIX
-- Run in Supabase → SQL Editor → New Query → Paste → Run.
-- Safe to re-run (every statement is idempotent).
--
-- WHY
-- ────
-- 1. "Could not update the dish."
--    The admin panel could not tick/untick a dish. The admin UPDATE policy on
--    public.menu_items depends on is_admin(), and Postgres applies the row
--    policies at write time — if any of them is missing or out of sync the
--    write is rejected and the panel shows a generic failure. Rather than
--    depend on the table policies being exactly right, availability is now
--    changed through set_dish_availability(): a SECURITY DEFINER function
--    that checks is_admin() itself and updates the row. The same pattern
--    place_order() already uses for orders.
--
-- 2. Unavailable dishes were invisible.
--    The public SELECT policy filtered to `is_available = true`, so a sold
--    out dish disappeared from the site completely. Now every dish is
--    readable and the app shows it greyed out with a "Not available" badge.
--    Ordering is still blocked server-side in two places:
--      · place_order() raises 'item_unavailable'
--      · the checkout action re-checks m.is_available
--
-- 3. Missing table policies
--    Re-created here so this file alone is enough. is_admin() and the
--    admin_users registry are re-declared too (security definer, fixed
--    search_path) so the helpers can never be missing.

-- ──── 0. Admin registry + helper (self-sufficient) ────
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;

drop policy if exists "read own admin row" on public.admin_users;
create policy "read own admin row"
  on public.admin_users for select to authenticated
  using (auth.uid() = user_id);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

-- ──── 1. Availability writes go through SECURITY DEFINER RPCs ────
-- is_admin() is checked INSIDE the function, so the write cannot be
-- bypassed by a caller who is not an admin.
create or replace function public.set_dish_availability(
  p_id uuid,
  p_available boolean
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  update public.menu_items
     set is_available = p_available
   where id = p_id;

  if not found then
    raise exception 'item_not_found' using errcode = 'P0002';
  end if;

  return true;
end;
$$;

create or replace function public.set_all_dishes_availability(
  p_available boolean
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  if not public.is_admin() then
    raise exception 'not_allowed' using errcode = '42501';
  end if;

  update public.menu_items set is_available = p_available;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.set_dish_availability(uuid, boolean) from public;
revoke all on function public.set_all_dishes_availability(boolean) from public;
grant execute on function public.set_dish_availability(uuid, boolean) to authenticated;
grant execute on function public.set_all_dishes_availability(boolean) to authenticated;

-- ──── 2. Menu policies, re-created so they are exactly right ────
-- Admins read every dish, available or not.
drop policy if exists "admin read menu" on public.menu_items;
create policy "admin read menu"
  on public.menu_items for select to authenticated
  using (public.is_admin());

-- Everyone can read every dish now. The app decides what to show; a dish
-- that is out of stock renders as "Not available" instead of vanishing.
drop policy if exists "public read menu" on public.menu_items;
create policy "public read menu"
  on public.menu_items for select to anon, authenticated
  using (true);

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

-- ──── 3. Customers read their own orders + items (bill page) ────
drop policy if exists "users read own orders" on public.orders;
create policy "users read own orders"
  on public.orders for select to authenticated
  using (auth.uid() = user_id);

create or replace function public.owns_order(p_order_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.orders
    where id = p_order_id and user_id = auth.uid()
  );
$$;

drop policy if exists "users read own order items" on public.order_items;
create policy "users read own order items"
  on public.order_items for select to authenticated
  using (public.owns_order(order_id));

-- ──── 4. Make sure the columns the app writes exist ────
alter table public.menu_items
  add column if not exists tags text[] not null default '{}';

-- DONE. After running this, deploy the app.
-- The app calls set_dish_availability() / set_all_dishes_availability().
-- If you deploy the new code BEFORE running this script, the admin panel
-- will report "Could not update the dish" and out-of-stock dishes will
-- still be hidden.
