-- ════════════════════════════════════════════════════════════════════════════
-- addons.sql — Zomato-style add-ons (Extra Egg / Extra Chicken on the bowls)
-- ════════════════════════════════════════════════════════════════════════════
-- Run once in the Supabase SQL Editor (idempotent — safe to re-run).
--
-- What it does:
--   1. Adds an `add_ons` JSONB column to menu_items. Question marks in the UI
--      read it directly; it may only be written via the admin menu editor.
--      Shape (set by menu-actions.ts): [{"id","name","price"}, ...]
--   2. Seeds the four flyer bowls with Extra Egg ₹10 / Extra Chicken ₹20.
--   3. Strips the old "Extra egg +₹10 · extra chicken +₹20." sentence from the
--      bowl descriptions — the choice sheet now does that job.
--   4. Rewrites place_order + place_manual_order so a cart line may carry
--      `addons: text[]` (addon IDs only). Ids are validated against the
--      dish's add_ons and PRICED FROM THE DATABASE — never from the client.
--      The kitchen ticket name becomes: "Egg Chicken Bowl (Extra Egg, Extra
--      Chicken)" with unit_price = base + add-ons, so order history and the
--      bill keep working unchanged.
--   5. No add-ons given? The RPCs behave exactly like before.

-- ── 1. Column ──────────────────────────────────────────────────────────────
alter table public.menu_items
  add column if not exists add_ons jsonb;

-- ── 2. Seed the flyer bowls ────────────────────────────────────────────────
update public.menu_items
   set add_ons = '[
         {"id":"extra-egg","name":"Extra Egg","price":10},
         {"id":"extra-chicken","name":"Extra Chicken","price":20}
       ]'::jsonb
 where name in ('Veg Loaded Bowl','Soya Egg Bowl','Egg Paneer Bowl','Egg Chicken Bowl');

update public.menu_items
   set add_ons = null
 where name is not null
   and name not in ('Veg Loaded Bowl','Soya Egg Bowl','Egg Paneer Bowl','Egg Chicken Bowl');

-- ── 3. Descriptions stop pre-announcing the prices ─────────────────────────
update public.menu_items
   set description = replace(
         description,
         ' Extra egg +₹10 · extra chicken +₹20.',
         ''
       )
 where description like '%Extra egg +₹10%';

-- ── 4. Add-on resolver — the DB is the price authority ─────────────────────
-- Client messages carry only addon IDs; this turns them into the dish's own
-- {id, name, price} rows and rejects anything the dish does not offer.
create or replace function public.resolve_addons(p_item_id uuid, p_addons jsonb)
returns jsonb
language plpgsql
stable
set search_path = public
as $$
declare
  v_out  jsonb := '[]'::jsonb;
  v_id   text;
  v_cfg  jsonb;
begin
  if p_addons is null or jsonb_typeof(p_addons) <> 'array' then
    raise exception 'bad_addons' using errcode = '22023';
  end if;
  if coalesce(jsonb_array_length(p_addons), 0) > 4 then
    raise exception 'bad_addons' using errcode = '22023';
  end if;

  for v_id in select jsonb_array_elements_text(p_addons) loop
    if v_id is null or char_length(btrim(v_id)) = 0 or char_length(v_id) > 60 then
      raise exception 'bad_addons' using errcode = '22023';
    end if;

    -- Duplicate ids: silently keep one (same extra twice is senseless).
    if exists (
      select 1 from jsonb_array_elements(v_out) e
       where e->>'id' = btrim(v_id)
    ) then
      continue;
    end if;

    select a into v_cfg
      from public.menu_items m,
           jsonb_array_elements(coalesce(m.add_ons, '[]'::jsonb)) a
     where m.id = p_item_id
       and a->>'id' = btrim(v_id);

    if not found then
      raise exception 'bad_addons' using errcode = '22023';
    end if;

    if v_cfg->>'name' is null
       or char_length(v_cfg->>'name') > 60
       or v_cfg->>'price' is null
       or v_cfg->>'price' !~ '^[0-9]+$'
       or (v_cfg->>'price')::int > 500 then
      raise exception 'bad_addons' using errcode = '22023';
    end if;

    v_out := v_out || v_cfg;
  end loop;

  return v_out;
end;
$$;

revoke all on function public.resolve_addons(uuid, jsonb) from public;
revoke all on function public.resolve_addons(uuid, jsonb) from anon;
grant execute on function public.resolve_addons(uuid, jsonb) to authenticated;

-- ── 5. place_order() — customer checkout, now add-on aware ────────────────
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
  v_addons jsonb;
  v_addon jsonb;
  v_addon_names text;
  v_unit int;
  v_line jsonb;
  v_total int := 0;
  v_count int := 0;
  v_lines jsonb := '[]'::jsonb;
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

  insert into public.orders (
    customer_name, customer_phone, address, total_inr, payment_method,
    distance_km, delivery_fee, user_id
  ) values (
    btrim(p_name), p_phone, btrim(p_address), v_total, p_payment,
    p_distance_km, p_delivery_fee, auth.uid()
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

  return v_order_id;
end;
$$;

revoke all on function public.place_order(text,text,text,text,int,numeric,jsonb) from public;
revoke all on function public.place_order(text,text,text,text,int,numeric,jsonb) from anon;
grant execute on function public.place_order(text,text,text,text,int,numeric,jsonb) to authenticated;

-- ── 6. place_manual_order() — staff orders, same add-on handling ───────────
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
  v_addons jsonb;
  v_addon jsonb;
  v_addon_names text;
  v_unit int;
  v_line jsonb;
  v_total int := 0;
  v_count int := 0;
  v_lines jsonb := '[]'::jsonb;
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

revoke all on function public.place_manual_order(text,text,text,text,int,numeric,jsonb) from public;
revoke all on function public.place_manual_order(text,text,text,text,int,numeric,jsonb) from anon;
grant execute on function public.place_manual_order(text,text,text,text,int,numeric,jsonb) to authenticated;
