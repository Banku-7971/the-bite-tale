-- ═══════════════════════════════════════════════════════════════════════
-- The Bite Tale — SECURITY HARDENING MIGRATION
-- Run in Supabase → SQL Editor → New Query → Paste → Run.
-- Safe to re-run (every statement is idempotent).
--
-- SELF-SUFFICIENT: this script creates anything it depends on that is
-- missing (the reviews table, the is_admin() helper). You do NOT need to
-- run reviews.sql first — but running the earlier migrations is still good
-- practice. Only schema.sql (tables) has to exist beforehand.
--
-- WHY
-- ───
-- 1. The old "anon insert orders" / "anon insert order items" policies used
--    `with check (true)`. The anon key ships in the browser bundle, so anyone
--    could POST straight to /rest/v1/orders and bypass the login check, the
--    captcha, every rate limit and the authoritative price lookup.
--    → Orders are now created ONLY through place_order() / place_manual_order(),
--      which are SECURITY DEFINER functions that re-validate everything.
-- 2. order_items could be attached to ANY order id → bills and analytics
--    could be corrupted. Same fix.
-- 3. reviews could be updated to flip `is_approved` → moderation bypass.
--    → Guard trigger now pins immutable columns for non-admins.
-- 4. recent_order_count() was executable by `anon` → public order-activity
--    lookup by phone number. The limit now lives inside place_order().
-- ═══════════════════════════════════════════════════════════════════════

-- ── 0a. Make sure the admin registry + helper exist ───────────────────
-- place_manual_order() calls public.is_admin(); if it is missing this
-- script would abort, so (re)define it here. It is idempotent.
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

-- ── 0b. Make sure the reviews table + its policies exist ───────────────
-- Same reason: the guard triggers below reference public.reviews, and a
-- missing relation aborts the WHOLE transaction (one big paste = all or
-- nothing).
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references public.menu_items(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  title text not null default '' check (char_length(title) <= 80),
  body text not null check (char_length(body) between 4 and 1000),
  is_approved boolean not null default true,
  created_at timestamptz not null default now(),
  unique (menu_item_id, user_id)
);

alter table public.reviews enable row level security;

drop policy if exists "public read reviews" on public.reviews;
create policy "public read reviews"
  on public.reviews for select
  using (is_approved = true);

drop policy if exists "users read own reviews" on public.reviews;
create policy "users read own reviews"
  on public.reviews for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "users insert own review" on public.reviews;
create policy "users insert own review"
  on public.reviews for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "users update own review" on public.reviews;
create policy "users update own review"
  on public.reviews for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "users delete own review" on public.reviews;
create policy "users delete own review"
  on public.reviews for delete to authenticated
  using (auth.uid() = user_id);

drop policy if exists "admin read all reviews" on public.reviews;
create policy "admin read all reviews"
  on public.reviews for select to authenticated
  using (public.is_admin());

drop policy if exists "admin manage reviews" on public.reviews;
create policy "admin manage reviews"
  on public.reviews for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admin delete reviews" on public.reviews;
create policy "admin delete reviews"
  on public.reviews for delete to authenticated
  using (public.is_admin());

-- ── 0c. Columns the RPCs rely on (harmless if already present) ─────────
alter table public.orders
  add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.orders
  add column if not exists distance_km numeric;
alter table public.orders
  add column if not exists delivery_fee int not null default 0;

-- Indexes that the rate-limit + "my orders" queries need.
create index if not exists orders_phone_created_idx
  on public.orders (customer_phone, created_at desc);
create index if not exists orders_user_created_idx
  on public.orders (user_id, created_at desc);
create index if not exists order_items_order_idx
  on public.order_items (order_id);

-- ═══ 1. ORDERS — kill the direct-insert hole ══════════════════════════

-- Public writes are gone. Orders can only be created by the RPCs below.
drop policy if exists "anon insert orders" on public.orders;
drop policy if exists "anon insert order items" on public.order_items;

-- Customers can read their own orders (read-only, no writes).
drop policy if exists "users read own orders" on public.orders;
create policy "users read own orders"
  on public.orders for select to authenticated
  using (auth.uid() = user_id);

-- Helper: does the signed-in customer own this order?
-- SECURITY DEFINER so the check cannot recurse through orders' own RLS.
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

revoke all on function public.owns_order(uuid) from public;
grant execute on function public.owns_order(uuid) to authenticated;

drop policy if exists "users read own order items" on public.order_items;
create policy "users read own order items"
  on public.order_items for select to authenticated
  using (public.owns_order(order_id));

-- ═══ 2. place_order() — customer checkout, atomic + price-authoritative ═
create or replace function public.place_order(
  p_name text,
  p_phone text,
  p_address text,
  p_payment text,
  p_delivery_fee int,
  p_distance_km numeric,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_elem jsonb;
  v_menu_id uuid;
  v_qty int;
  v_price int;
  v_name text;
  v_available boolean;
  v_total int := 0;
  v_count int := 0;
begin
  -- Caller must be a signed-in customer.
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  -- Field validation (mirrors the DB CHECK constraints).
  if p_name is null or char_length(btrim(p_name)) < 2 or char_length(p_name) > 80 then
    raise exception 'bad_name' using errcode = '22023';
  end if;
  if p_phone is null or p_phone !~ '^[6-9][0-9]{9}$' then
    raise exception 'bad_phone' using errcode = '22023';
  end if;
  if p_address is null or char_length(btrim(p_address)) < 10 or char_length(p_address) > 500 then
    raise exception 'bad_address' using errcode = '22023';
  end if;
  if p_payment is null or p_payment not in ('cod','upi') then
    raise exception 'bad_payment' using errcode = '22023';
  end if;
  if p_delivery_fee is null or p_delivery_fee < 0 or p_delivery_fee > 500 then
    raise exception 'bad_fee' using errcode = '22023';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'bad_items' using errcode = '22023';
  end if;

  -- DB-backed flood limit: 5 orders per phone per hour. Lives inside the
  -- transaction so parallel requests cannot race past it.
  if (select count(*) from public.orders
       where customer_phone = p_phone
         and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  -- Authoritative pricing straight from the menu (never trust the client).
  for v_elem in select * from jsonb_array_elements(p_items) loop
    v_menu_id := (v_elem->>'menu_item_id')::uuid;
    v_qty := (v_elem->>'qty')::int;

    if v_qty is null or v_qty < 1 or v_qty > 20 then
      raise exception 'bad_qty' using errcode = '22023';
    end if;

    select m.price_inr, m.name, m.is_available
      into v_price, v_name, v_available
      from public.menu_items m
     where m.id = v_menu_id;

    if not found then
      raise exception 'item_not_found' using errcode = '22023';
    end if;
    if v_available is not true then
      raise exception 'item_unavailable' using errcode = '22023';
    end if;

    v_total := v_total + (v_price * v_qty);
    v_count := v_count + 1;
  end loop;

  if v_count = 0 or v_count > 10 then
    raise exception 'bad_items' using errcode = '22023';
  end if;
  if v_total <= 0 or v_total > 20000 then
    raise exception 'bad_total' using errcode = '22023';
  end if;

  insert into public.orders (
    customer_name, customer_phone, address, total_inr, payment_method,
    distance_km, delivery_fee, user_id
  ) values (
    btrim(p_name), p_phone, btrim(p_address), v_total, p_payment,
    p_distance_km, p_delivery_fee, auth.uid()
  ) returning id into v_order_id;

  -- Line items (same validated rows → the bill can never be empty).
  for v_elem in select * from jsonb_array_elements(p_items) loop
    v_menu_id := (v_elem->>'menu_item_id')::uuid;
    v_qty := (v_elem->>'qty')::int;

    select m.price_inr, m.name
      into v_price, v_name
      from public.menu_items m
     where m.id = v_menu_id;

    insert into public.order_items
      (order_id, menu_item_id, item_name, qty, unit_price_inr)
    values
      (v_order_id, v_menu_id, v_name, v_qty, v_price);
  end loop;

  return v_order_id;
end;
$$;

revoke all on function public.place_order(text,text,text,text,int,numeric,jsonb) from public;
grant execute on function public.place_order(text,text,text,text,int,numeric,jsonb) to authenticated;

-- ═══ 3. place_manual_order() — staff-entered orders (admin only) ══════
create or replace function public.place_manual_order(
  p_name text,
  p_phone text,
  p_address text,
  p_payment text,
  p_delivery_fee int,
  p_distance_km numeric,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_elem jsonb;
  v_menu_id uuid;
  v_qty int;
  v_price int;
  v_name text;
  v_available boolean;
  v_total int := 0;
  v_count int := 0;
begin
  -- Only admins may create manual orders.
  if not public.is_admin() then
    raise exception 'not_allowed' using errcode = 'P0001';
  end if;

  if p_name is null or char_length(btrim(p_name)) < 2 or char_length(p_name) > 80 then
    raise exception 'bad_name' using errcode = '22023';
  end if;
  if p_phone is null or p_phone !~ '^[6-9][0-9]{9}$' then
    raise exception 'bad_phone' using errcode = '22023';
  end if;
  if p_address is null or char_length(btrim(p_address)) < 10 or char_length(p_address) > 500 then
    raise exception 'bad_address' using errcode = '22023';
  end if;
  if p_payment is null or p_payment not in ('cod','upi') then
    raise exception 'bad_payment' using errcode = '22023';
  end if;
  if p_delivery_fee is null or p_delivery_fee < 0 or p_delivery_fee > 500 then
    raise exception 'bad_fee' using errcode = '22023';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'bad_items' using errcode = '22023';
  end if;

  -- No per-phone limit for staff orders (walk-ins share one house phone).
  for v_elem in select * from jsonb_array_elements(p_items) loop
    v_menu_id := (v_elem->>'menu_item_id')::uuid;
    v_qty := (v_elem->>'qty')::int;

    if v_qty is null or v_qty < 1 or v_qty > 20 then
      raise exception 'bad_qty' using errcode = '22023';
    end if;

    select m.price_inr, m.name, m.is_available
      into v_price, v_name, v_available
      from public.menu_items m
     where m.id = v_menu_id;

    if not found then
      raise exception 'item_not_found' using errcode = '22023';
    end if;
    if v_available is not true then
      raise exception 'item_unavailable' using errcode = '22023';
    end if;

    v_total := v_total + (v_price * v_qty);
    v_count := v_count + 1;
  end loop;

  if v_count = 0 or v_count > 15 then
    raise exception 'bad_items' using errcode = '22023';
  end if;
  if v_total <= 0 or v_total > 50000 then
    raise exception 'bad_total' using errcode = '22023';
  end if;

  insert into public.orders (
    customer_name, customer_phone, address, total_inr, payment_method,
    distance_km, delivery_fee, user_id
  ) values (
    btrim(p_name), p_phone, btrim(p_address), v_total, p_payment,
    p_distance_km, p_delivery_fee, null
  ) returning id into v_order_id;

  for v_elem in select * from jsonb_array_elements(p_items) loop
    v_menu_id := (v_elem->>'menu_item_id')::uuid;
    v_qty := (v_elem->>'qty')::int;

    select m.price_inr, m.name
      into v_price, v_name
      from public.menu_items m
     where m.id = v_menu_id;

    insert into public.order_items
      (order_id, menu_item_id, item_name, qty, unit_price_inr)
    values
      (v_order_id, v_menu_id, v_name, v_qty, v_price);
  end loop;

  return v_order_id;
end;
$$;

revoke all on function public.place_manual_order(text,text,text,text,int,numeric,jsonb) from public;
grant execute on function public.place_manual_order(text,text,text,text,int,numeric,jsonb) to authenticated;

-- ═══ 4. REVIEWS — stop the moderation bypass ══════════════════════════
-- Non-admins may edit rating/title/body only. is_approved, user_id,
-- menu_item_id and created_at are pinned by this trigger.
create or replace function public.reviews_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_admin() then
    return new;
  end if;
  if new.user_id is distinct from old.user_id then
    new.user_id := old.user_id;
  end if;
  if new.menu_item_id is distinct from old.menu_item_id then
    new.menu_item_id := old.menu_item_id;
  end if;
  if new.is_approved is distinct from old.is_approved then
    new.is_approved := old.is_approved;
  end if;
  if new.created_at is distinct from old.created_at then
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;

drop trigger if exists reviews_guard on public.reviews;
create trigger reviews_guard
  before update on public.reviews
  for each row execute function public.reviews_guard();

-- Deterministic insert: a customer cannot forge who/when a review was
-- posted, nor park an unapproved row.
create or replace function public.reviews_guard_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    new.created_at := now();
    new.is_approved := true;
  end if;
  return new;
end;
$$;

drop trigger if exists reviews_guard_insert on public.reviews;
create trigger reviews_guard_insert
  before insert on public.reviews
  for each row execute function public.reviews_guard_insert();

-- ═══ 5. recent_order_count — no longer public ═════════════════════════
-- The rate limit moved inside place_order(); this helper is not callable
-- by anyone outside the app role any more.
-- Wrapped in a DO block because the function may not exist on this project
-- (it comes from admin-update-2.sql) — and a missing function would
-- otherwise abort the whole migration.
do $$
begin
  if to_regprocedure('public.recent_order_count(text)') is not null then
    execute 'revoke all on function public.recent_order_count(text) from public';
    execute 'revoke execute on function public.recent_order_count(text) from anon, authenticated';
  end if;
end
$$;

-- ═══ 6. Categories — admins can now rename / remove them ══════════════
drop policy if exists "admin update categories" on public.categories;
create policy "admin update categories"
  on public.categories for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admin delete categories" on public.categories;
create policy "admin delete categories"
  on public.categories for delete to authenticated
  using (public.is_admin());

-- ═══ 7. Public menu read — keep hidden dishes hidden for the public ════
drop policy if exists "public read menu" on public.menu_items;
create policy "public read menu"
  on public.menu_items for select to anon, authenticated
  using (is_available = true);

-- ═══════════════════════════════════════════════════════════════════════
-- DONE. After running this, deploy the app.
-- The app calls place_order() / place_manual_order() — if you deploy the
-- new code BEFORE running this script, checkout will report
-- "Checkout is unavailable — database upgrade pending".
-- ═══════════════════════════════════════════════════════════════════════
