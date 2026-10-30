-- ═════════════════════════════════════════════════════════════════════════════
--  ORDER TRACKING — PRIVATE
--
--  /orders no longer accepts a phone number. Customers must be logged in, and
--  the tracking RPC resolves the caller's identity from their session. It is
--  no longer possible to look up someone else's orders by typing a number.
--
--  Website orders are already stamped with the buyer's account (place_order
--  sets user_id = auth.uid()), so ownership is enforced by the database.
--
--  RUN: Supabase Dashboard → SQL Editor → paste this file → Run.
-- ═════════════════════════════════════════════════════════════════════════════

-- 1. Kill the old public phone-lookup RPC (anyone could query any number).
drop function if exists public.track_orders(text);

-- 2. Session-bound tracking. SECURITY DEFINER so it can read orders despite
--    RLS, but the WHERE clause is built ONLY from auth.uid() — never from any
--    user-supplied value.
create or replace function public.track_orders_my()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at desc), '[]'::jsonb)
  from (
    select
      o.id::text as id,
      o.created_at,
      o.status,
      o.order_type,
      o.table_label,
      o.token_no,
      o.customer_name,
      o.total_inr,
      o.charges_inr,
      o.delivery_fee,
      o.payment_method,
      o.payment_status,
      o.distance_km,
      o.cancel_reason,
      (
        select coalesce(jsonb_agg(jsonb_build_object(
                 'name', i.item_name, 'qty', i.qty, 'price', i.unit_price_inr
               ) order by i.created_at), '[]'::jsonb)
        from public.order_items i
        where i.order_id = o.id
      ) as items
    from public.orders o
    where o.user_id = auth.uid()
       or (
         -- Walk-in / POS bills paid on the same number as one of this
         -- account's own online orders. The phone comes from the caller's
         -- own linked rows — never from user input.
         o.user_id is null
         and o.customer_phone = (
           select o2.customer_phone
             from public.orders o2
            where o2.user_id = auth.uid()
            order by o2.created_at desc
            limit 1
         )
       )
    limit 30
  ) t;
$$;

revoke all on function public.track_orders_my() from public;
revoke all on function public.track_orders_my() from anon;
grant execute on function public.track_orders_my() to authenticated;

-- 3. Belt & suspenders: kill any leftover public helpers from older scripts
--    (recent_order_count exposed per-phone order activity to anonymous
--    callers; the rate limit now lives inside place_order instead).
do $$
begin
  if to_regprocedure('public.recent_order_count(text)') is not null then
    execute 'revoke all on function public.recent_order_count(text) from public';
    execute 'revoke execute on function public.recent_order_count(text) from anon, authenticated';
  end if;
end
$$;
