-- ═══════════════════════════════════════════════════════════════════════════════
-- bills67.sql — FULL POS BILLING for The Bite Tale (/bills67)
-- Run in Supabase → SQL Editor → New query → paste → Run.
-- Idempotent: safe to re-run.
-- SELF-SUFFICIENT: you do NOT need billing.sql first — this file includes
-- everything from it (payment_status, daily_sales) plus all POS additions.
--
-- WHAT IT ADDS (the Petpooja-style system):
--   1. order_type  → dine_in / delivery / pickup on every order
--   2. dine_tables → your dine-in tables (occupancy is derived live from bills)
--   3. discount_inr / charges_inr / table_label / cancel_reason on orders
--   4. day_closes  → day-close (Z-report): expected vs counted cash/UPI
--   5. pos_customers → customer CRM view (phone → orders, lifetime spend)
--   6. daily_sales v2 → adds discounts, charges, dine-in/pickup/delivery split
--   7. place_manual_order v3 → add-ons + order type + table + discount +
--      charges + settle-at-counter (paid/pending) in ONE atomic insert
-- ═══════════════════════════════════════════════════════════════════════════════

-- ── 1. New columns on orders ──────────────────────────────────────────────────
alter table public.orders
  add column if not exists payment_status text
    not null default 'pending'
    check (payment_status in ('pending', 'paid', 'unpaid'));

alter table public.orders
  add column if not exists order_type text
    not null default 'delivery'
    check (order_type in ('dine_in', 'delivery', 'pickup'));

-- Snapshot of the table name on the bill (e.g. "T4"). No FK on purpose:
-- deleting a table in the POS must never break old bills.
alter table public.orders
  add column if not exists table_label text;

alter table public.orders
  add column if not exists discount_inr int
    not null default 0
    check (discount_inr between 0 and 10000);

-- Packing / service charge (staff-entered at the counter).
alter table public.orders
  add column if not exists charges_inr int
    not null default 0
    check (charges_inr between 0 and 500);

alter table public.orders
  add column if not exists cancel_reason text;

-- Address is now REQUIRED only for delivery — dine-in/pickup skip it.
do $$
begin
  alter table public.orders drop constraint if exists orders_address_check;
  if not exists (
    select 1 from pg_constraint
    where conname = 'orders_address_check'
      and conrelid = 'public.orders'::regclass
  ) then
    alter table public.orders
      add constraint orders_address_check
      check (order_type in ('dine_in', 'pickup') or char_length(address) between 10 and 500);
  end if;
end
$$;

-- Indexes for the POS, kitchen and reports.
create index if not exists idx_orders_status_created
  on public.orders(status, created_at desc);
create index if not exists idx_orders_payment_status
  on public.orders(payment_status);
create index if not exists idx_orders_type_created
  on public.orders(order_type, created_at desc);

-- ── 2. Dine-in tables (config only — "occupied" is derived from open bills) ──
create table if not exists public.dine_tables (
  id uuid primary key default gen_random_uuid(),
  label text not null unique check (char_length(btrim(label)) between 1 and 20),
  seats int not null default 2 check (seats between 1 and 30),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.dine_tables enable row level security;

drop policy if exists "admin read tables" on public.dine_tables;
create policy "admin read tables"
  on public.dine_tables for select to authenticated
  using (public.is_admin());

drop policy if exists "admin manage tables" on public.dine_tables;
create policy "admin manage tables"
  on public.dine_tables for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ── 3. Day closes (Z-report) ──────────────────────────────────────────────────
create table if not exists public.day_closes (
  sale_date date primary key,
  opening_float int not null default 0 check (opening_float between 0 and 100000),
  expected_cash int not null default 0,
  expected_upi int not null default 0,
  counted_cash int not null default 0 check (counted_cash between 0 and 100000),
  counted_upi int not null default 0 check (counted_upi between 0 and 100000),
  order_count int not null default 0,
  note text check (char_length(note) <= 500),
  closed_at timestamptz not null default now(),
  closed_by uuid references auth.users(id) on delete set null
);

alter table public.day_closes enable row level security;

drop policy if exists "admin read day closes" on public.day_closes;
create policy "admin read day closes"
  on public.day_closes for select to authenticated
  using (public.is_admin());

drop policy if exists "admin manage day closes" on public.day_closes;
create policy "admin manage day closes"
  on public.day_closes for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ── 4. Customer CRM view ──────────────────────────────────────────────────────
-- security_invoker = orders RLS still applies (only admins can read it).
drop view if exists public.pos_customers;

create view public.pos_customers
with (security_invoker = true) as
with agg as (
  select
    customer_phone,
    count(*) as order_count,
    coalesce(sum(total_inr + charges_inr + delivery_fee), 0) as lifetime_value,
    max(created_at) as last_order_at
  from public.orders
  where status <> 'cancelled'
  group by customer_phone
)
select distinct on (a.customer_phone)
  a.customer_phone as phone,
  o.customer_name as name,
  a.order_count,
  a.lifetime_value,
  a.last_order_at
from agg a
join public.orders o
  on o.customer_phone = a.customer_phone
 and o.created_at = a.last_order_at
 and o.status <> 'cancelled'
order by a.customer_phone, o.created_at desc;

revoke all on public.pos_customers from anon;
revoke all on public.pos_customers from public;
grant select on public.pos_customers to authenticated;
grant select on public.pos_customers to service_role;

-- ── 5. daily_sales v2 (discounts, charges, dine-in/pickup/delivery split) ────
drop view if exists public.daily_sales;

create view public.daily_sales
with (security_invoker = true) as
select
  (created_at at time zone 'Asia/Kolkata')::date as sale_date,
  count(*) as order_count,
  count(*) filter (where order_type = 'dine_in') as dine_in_count,
  count(*) filter (where order_type = 'delivery') as delivery_count,
  count(*) filter (where order_type = 'pickup') as pickup_count,
  coalesce(sum(total_inr), 0) as net_revenue,
  coalesce(sum(charges_inr), 0) as charges_revenue,
  coalesce(sum(delivery_fee), 0) as delivery_revenue,
  coalesce(sum(discount_inr), 0) as discount_given,
  coalesce(sum(total_inr + charges_inr + delivery_fee), 0) as gross_revenue,
  coalesce(sum(total_inr + charges_inr + delivery_fee)
           filter (where payment_method = 'cod'), 0) as cash_revenue,
  coalesce(sum(total_inr + charges_inr + delivery_fee)
           filter (where payment_method = 'upi'), 0) as upi_revenue,
  count(*) filter (where payment_status = 'paid') as paid_count,
  count(*) filter (where payment_status = 'pending') as pending_count
from public.orders
where status <> 'cancelled'
group by 1
order by 1 desc;

revoke all on public.daily_sales from anon;
revoke all on public.daily_sales from public;
grant select on public.daily_sales to authenticated;
grant select on public.daily_sales to service_role;

-- ── 6. place_manual_order v3 — the POS "Save & print bill" RPC ────────────────
-- Old 7-arg version replaced by this one (defaults keep older callers working).
drop function if exists public.place_manual_order(text, text, text, text, int, numeric, jsonb);

create or replace function public.place_manual_order(
  p_name text,
  p_phone text,
  p_address text,
  p_payment text,
  p_delivery_fee int,
  p_distance_km numeric,
  p_items jsonb,
  p_order_type text default 'delivery',
  p_discount_inr int default 0,
  p_charges_inr int default 0,
  p_table_label text default null,
  p_payment_status text default 'pending'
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
  v_addons jsonb;
  v_addon jsonb;
  v_addon_names text;
  v_unit int;
  v_line jsonb;
  v_subtotal int := 0;
  v_count int := 0;
  v_lines jsonb := '[]'::jsonb;
  v_discount int;
  v_charges int;
  v_total int;
  v_fee int;
  v_dist numeric;
  v_type text;
  v_table text;
  v_pay_status text;
begin
  -- Admins only.
  if not public.is_admin() then
    raise exception 'not_allowed' using errcode = 'P0001';
  end if;

  v_type := coalesce(p_order_type, 'delivery');
  if v_type not in ('dine_in', 'delivery', 'pickup') then
    raise exception 'bad_type' using errcode = '22023';
  end if;

  if p_name is null or char_length(btrim(p_name)) < 2 or char_length(p_name) > 80 then
    raise exception 'bad_name' using errcode = '22023';
  end if;
  if p_phone is null or p_phone !~ '^[6-9][0-9]{9}$' then
    raise exception 'bad_phone' using errcode = '22023';
  end if;

  -- Address required for delivery only (the table CHECK mirrors this).
  if v_type = 'delivery' then
    if p_address is null or char_length(btrim(p_address)) < 10 or char_length(p_address) > 500 then
      raise exception 'bad_address' using errcode = '22023';
    end if;
  end if;

  if p_payment is null or p_payment not in ('cod', 'upi') then
    raise exception 'bad_payment' using errcode = '22023';
  end if;

  -- Only delivery carries a fee / distance.
  if v_type = 'delivery' then
    if p_delivery_fee is null or p_delivery_fee < 0 or p_delivery_fee > 500 then
      raise exception 'bad_fee' using errcode = '22023';
    end if;
    v_fee := p_delivery_fee;
    v_dist := p_distance_km;
    if v_dist is not null and (v_dist < 0 or v_dist > 100) then
      raise exception 'bad_distance' using errcode = '22023';
    end if;
  else
    v_fee := 0;
    v_dist := null;
  end if;

  -- Dine-in must sit at a table.
  if v_type = 'dine_in' then
    v_table := btrim(coalesce(p_table_label, ''));
    if v_table = '' or char_length(v_table) > 20 then
      raise exception 'bad_table' using errcode = '22023';
    end if;
  else
    v_table := null;
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'bad_items' using errcode = '22023';
  end if;

  -- Authoritative pricing from the menu + add-ons (never trust the POS client).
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

    v_subtotal := v_subtotal + (v_unit * v_qty);
    v_count := v_count + 1;
  end loop;

  if v_count = 0 or v_count > 15 then
    raise exception 'bad_items' using errcode = '22023';
  end if;
  if v_subtotal <= 0 or v_subtotal > 50000 then
    raise exception 'bad_total' using errcode = '22023';
  end if;

  -- Staff discount + packing/service charges, clamped by the DB.
  v_discount := coalesce(p_discount_inr, 0);
  if v_discount < 0 or v_discount > 10000 or v_discount >= v_subtotal then
    raise exception 'bad_discount' using errcode = '22023';
  end if;
  v_charges := coalesce(p_charges_inr, 0);
  if v_charges < 0 or v_charges > 500 then
    raise exception 'bad_charges' using errcode = '22023';
  end if;

  v_total := v_subtotal - v_discount;
  if v_total < 1 or v_total > 50000 then
    raise exception 'bad_total' using errcode = '22023';
  end if;

  v_pay_status := coalesce(p_payment_status, 'pending');
  if v_pay_status not in ('pending', 'paid', 'unpaid') then
    v_pay_status := 'pending';
  end if;

  insert into public.orders (
    customer_name, customer_phone, address, total_inr, payment_method,
    distance_km, delivery_fee, user_id, payment_status, order_type,
    table_label, discount_inr, charges_inr
  ) values (
    btrim(p_name), p_phone,
    case when v_type = 'delivery' then btrim(p_address) else coalesce(btrim(p_address), '') end,
    v_total, p_payment, v_dist, v_fee, null,
    v_pay_status, v_type, v_table, v_discount, v_charges
  ) returning id into v_order_id;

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

  return v_order_id;
end;
$$;

revoke all on function public.place_manual_order(text, text, text, text, int, numeric, jsonb, text, int, int, text, text) from public;
revoke all on function public.place_manual_order(text, text, text, text, int, numeric, jsonb, text, int, int, text, text) from anon;
grant execute on function public.place_manual_order(text, text, text, text, int, numeric, jsonb, text, int, int, text, text) to authenticated;

-- ═══ DONE. Next: deploy is already live — just start using /bills67. ═════════
