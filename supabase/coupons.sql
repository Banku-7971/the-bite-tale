-- The Bite Tale — COUPON CODES (run in Supabase SQL Editor)
-- Adds admin-managed coupons, redemption tracking, and coupon-aware checkout.
-- Safe to re-run.

-- ── 1. Tables ──────────────────────────────────────────────────────────────
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null,
  description text not null default '',
  kind text not null check (kind in ('percent', 'flat', 'delivery')),
  percent_off int check (percent_off is null or percent_off between 1 and 100),
  amount_off int check (amount_off is null or amount_off between 1 and 10000),
  max_discount_inr int check (max_discount_inr is null or max_discount_inr between 1 and 10000),
  delivery_mode text check (
    delivery_mode is null or delivery_mode in ('cap39', 'base_free', 'full')
  ),
  min_order_inr int not null default 0 check (min_order_inr between 0 and 20000),
  max_uses int check (max_uses is null or max_uses between 1 and 100000),
  per_user_limit int check (per_user_limit is null or per_user_limit between 1 and 1000),
  expires_at timestamptz,
  is_active boolean not null default true,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint coupons_code_upper check (code = upper(code)),
  constraint coupons_shape check (
    (kind = 'percent' and percent_off is not null and amount_off is null and delivery_mode is null)
    or (kind = 'flat' and amount_off is not null and percent_off is null and delivery_mode is null)
    or (kind = 'delivery' and delivery_mode is not null and percent_off is null and amount_off is null)
  )
);

create unique index if not exists coupons_code_key on public.coupons (code);

create table if not exists public.coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  coupon_id uuid not null references public.coupons(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  discount_inr int not null default 0 check (discount_inr >= 0),
  delivery_discount_inr int not null default 0 check (delivery_discount_inr >= 0),
  created_at timestamptz not null default now(),
  unique (coupon_id, order_id)
);

create index if not exists coupon_redemptions_coupon_idx
  on public.coupon_redemptions (coupon_id, user_id);

-- ── 2. Order columns ───────────────────────────────────────────────────────
alter table public.orders add column if not exists coupon_code text;
alter table public.orders add column if not exists discount_inr int;
alter table public.orders add column if not exists delivery_discount_inr int not null default 0;

-- bills67.sql already added a nullable discount_inr column. Normalise it.
update public.orders set discount_inr = 0 where discount_inr is null;
alter table public.orders alter column discount_inr set default 0;

-- ── 3. RLS ─────────────────────────────────────────────────────────────────
alter table public.coupons enable row level security;
alter table public.coupon_redemptions enable row level security;

drop policy if exists "admins manage coupons" on public.coupons;
create policy "admins manage coupons"
  on public.coupons for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admins read coupon redemptions" on public.coupon_redemptions;
create policy "admins read coupon redemptions"
  on public.coupon_redemptions for select to authenticated
  using (public.is_admin());

grant select, insert, update, delete on public.coupons to authenticated;
grant select on public.coupon_redemptions to authenticated;

-- ── 4. Coupon evaluation ───────────────────────────────────────────────────
-- One place for all coupon maths. p_lock = true serialises redemptions of the
-- same coupon so max_uses / per_user_limit cannot be raced past.
create or replace function public.coupon_eval(
  p_code text,
  p_subtotal int,
  p_delivery_fee int,
  p_lock boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_c public.coupons%rowtype;
  v_discount int := 0;
  v_delivery_discount int := 0;
  v_final_delivery int := 0;
  v_used int := 0;
  v_user_used int := 0;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;
  if p_subtotal is null or p_subtotal <= 0 or p_subtotal > 20000 then
    raise exception 'bad_total' using errcode = '22023';
  end if;
  if p_delivery_fee is null or p_delivery_fee < 0 or p_delivery_fee > 500 then
    raise exception 'bad_fee' using errcode = '22023';
  end if;
  if p_code is null or btrim(p_code) = '' then
    raise exception 'coupon_not_found' using errcode = 'P0001';
  end if;

  if p_lock then
    select * into v_c from public.coupons
     where code = upper(btrim(p_code))
     for update;
  else
    select * into v_c from public.coupons
     where code = upper(btrim(p_code));
  end if;
  if not found then
    raise exception 'coupon_not_found' using errcode = 'P0001';
  end if;

  if not v_c.is_active then
    raise exception 'coupon_inactive' using errcode = 'P0001';
  end if;
  if v_c.expires_at is not null and v_c.expires_at <= now() then
    raise exception 'coupon_expired' using errcode = 'P0001';
  end if;
  if p_subtotal < v_c.min_order_inr then
    raise exception 'coupon_min_order' using errcode = 'P0001';
  end if;

  select count(*) into v_used
    from public.coupon_redemptions r
    join public.orders o on o.id = r.order_id
   where r.coupon_id = v_c.id and o.status <> 'cancelled';
  if v_c.max_uses is not null and v_used >= v_c.max_uses then
    raise exception 'coupon_exhausted' using errcode = 'P0001';
  end if;

  if v_c.per_user_limit is not null then
    select count(*) into v_user_used
      from public.coupon_redemptions r
      join public.orders o on o.id = r.order_id
     where r.coupon_id = v_c.id
       and r.user_id = auth.uid()
       and o.status <> 'cancelled';
    if v_user_used >= v_c.per_user_limit then
      raise exception 'coupon_user_limit' using errcode = 'P0001';
    end if;
  end if;

  if v_c.kind = 'percent' then
    v_discount := floor(p_subtotal::numeric * v_c.percent_off / 100.0)::int;
    if v_c.max_discount_inr is not null then
      v_discount := least(v_discount, v_c.max_discount_inr);
    end if;
  elsif v_c.kind = 'flat' then
    v_discount := v_c.amount_off;
  else
    -- Delivery coupon. Base fee is ₹39; ₹8/km is charged only beyond 2 km.
    if v_c.delivery_mode = 'cap39' then
      -- Customer pays ₹39 at most; every per-km charge is free.
      v_delivery_discount := greatest(p_delivery_fee - 39, 0);
    elsif v_c.delivery_mode = 'base_free' then
      -- ₹39 base waived; customer still pays the ₹8/km distance part.
      v_delivery_discount := least(39, p_delivery_fee);
    elsif v_c.delivery_mode = 'full' then
      v_delivery_discount := p_delivery_fee;
    end if;
  end if;

  -- total_inr has a > 0 check and discount_inr is capped at 10000.
  v_discount := greatest(0, least(v_discount, p_subtotal - 1, 10000));
  v_delivery_discount := greatest(0, least(v_delivery_discount, p_delivery_fee));
  v_final_delivery := p_delivery_fee - v_delivery_discount;

  if v_discount + v_delivery_discount <= 0 then
    raise exception 'coupon_no_effect' using errcode = 'P0001';
  end if;

  return jsonb_build_object(
    'id', v_c.id,
    'code', v_c.code,
    'kind', v_c.kind,
    'delivery_mode', v_c.delivery_mode,
    'description', v_c.description,
    'discount_inr', v_discount,
    'delivery_discount_inr', v_delivery_discount,
    'delivery_fee', v_final_delivery,
    'grand_total', p_subtotal - v_discount + v_final_delivery
  );
end;
$$;

revoke all on function public.coupon_eval(text, int, int, boolean) from public;
revoke all on function public.coupon_eval(text, int, int, boolean) from anon;
revoke all on function public.coupon_eval(text, int, int, boolean) from authenticated;

-- Customer-safe preview (no coupon id leaked).
create or replace function public.coupon_preview(
  p_code text,
  p_subtotal int,
  p_delivery_fee int
)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select public.coupon_eval(p_code, p_subtotal, p_delivery_fee, false) - 'id';
$$;

revoke all on function public.coupon_preview(text, int, int) from public;
revoke all on function public.coupon_preview(text, int, int) from anon;
grant execute on function public.coupon_preview(text, int, int) to authenticated;

-- ── 5. place_order() — coupon aware ────────────────────────────────────────
-- Drop the old 7-argument signature so PostgREST never has to choose between
-- two overloads. Also drop any previous 8-argument version so the return type
-- can change safely on re-runs.
drop function if exists public.place_order(text, text, text, text, int, numeric, jsonb);
drop function if exists public.place_order(text, text, text, text, int, numeric, jsonb, text);

create or replace function public.place_order(
  p_name text,
  p_phone text,
  p_address text,
  p_payment text,
  p_delivery_fee int,
  p_distance_km numeric,
  p_items jsonb,
  p_coupon_code text default null
)
returns jsonb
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
  v_addons jsonb;
  v_addon jsonb;
  v_addon_names text;
  v_unit int;
  v_line jsonb;
  v_total int := 0;
  v_count int := 0;
  v_lines jsonb := '[]'::jsonb;
  v_coupon jsonb := null;
  v_coupon_code text := null;
  v_discount int := 0;
  v_delivery_discount int := 0;
  v_delivery_fee int := p_delivery_fee;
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

  -- Authoritative pricing straight from the menu (never trust the client) —
  -- including every add-on price.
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

    v_addons := public.resolve_addons(v_menu_id, coalesce(v_elem->'addons', '[]'::jsonb));
    v_unit := v_price;
    v_addon_names := null;
    for v_addon in select * from jsonb_array_elements(v_addons) loop
      v_unit := v_unit + (v_addon->>'price')::int;
      v_addon_names := case
        when v_addon_names is null then v_addon->>'name'
        else v_addon_names || ', ' || v_addon->>'name'
      end;
    end loop;

    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'menu_item_id', v_menu_id,
      'qty', v_qty,
      'name', v_name || case
        when v_addon_names is null then ''
        else ' (' || v_addon_names || ')'
      end,
      'unit_price', v_unit
    ));

    v_total := v_total + (v_unit * v_qty);
    v_count := v_count + 1;
  end loop;

  if v_count = 0 or v_count > 10 then
    raise exception 'bad_items' using errcode = '22023';
  end if;
  if v_total <= 0 or v_total > 20000 then
    raise exception 'bad_total' using errcode = '22023';
  end if;

  -- Coupon maths runs inside the same transaction, with the coupon row locked,
  -- so usage limits cannot be raced.
  if p_coupon_code is not null and btrim(p_coupon_code) <> '' then
    v_coupon := public.coupon_eval(p_coupon_code, v_total, p_delivery_fee, true);
    v_coupon_code := v_coupon->>'code';
    v_discount := (v_coupon->>'discount_inr')::int;
    v_delivery_discount := (v_coupon->>'delivery_discount_inr')::int;
    v_delivery_fee := (v_coupon->>'delivery_fee')::int;
  end if;

  insert into public.orders (
    customer_name, customer_phone, address, total_inr, payment_method,
    distance_km, delivery_fee, user_id, coupon_code, discount_inr,
    delivery_discount_inr
  ) values (
    btrim(p_name), p_phone, btrim(p_address), v_total - v_discount, p_payment,
    p_distance_km, v_delivery_fee, auth.uid(), v_coupon_code, v_discount,
    v_delivery_discount
  ) returning id into v_order_id;

  -- Line items (same validated rows → the bill can never be empty).
  for v_line in select * from jsonb_array_elements(v_lines) loop
    insert into public.order_items
      (order_id, menu_item_id, item_name, qty, unit_price_inr)
    values
      (v_order_id,
       (v_line->>'menu_item_id')::uuid,
       v_line->>'name',
       (v_line->>'qty')::int,
       (v_line->>'unit_price')::int);
  end loop;

  if v_coupon_code is not null then
    insert into public.coupon_redemptions
      (coupon_id, user_id, order_id, discount_inr, delivery_discount_inr)
    values
      ((v_coupon->>'id')::uuid, auth.uid(), v_order_id, v_discount,
       v_delivery_discount);
  end if;

  return jsonb_build_object(
    'order_id', v_order_id,
    'subtotal', v_total,
    'discount', v_discount,
    'delivery_discount', v_delivery_discount,
    'delivery_fee', v_delivery_fee,
    'grand_total', v_total - v_discount + v_delivery_fee,
    'coupon_code', v_coupon_code
  );
end;
$$;

revoke all on function public.place_order(text, text, text, text, int, numeric, jsonb, text) from public;
revoke all on function public.place_order(text, text, text, text, int, numeric, jsonb, text) from anon;
grant execute on function public.place_order(text, text, text, text, int, numeric, jsonb, text) to authenticated;

-- Make PostgREST pick up the new function signatures immediately.
notify pgrst, 'reload schema';
