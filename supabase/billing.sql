-- ═══════════════════════════════════════════════════════════════════════════════
-- billing.sql — Payment status + daily sales for The Bite Tale
-- Run in Supabase SQL Editor → New Query → Paste → Run.
-- Idempotent: safe to re-run.
--
-- NOTE: Postgres does NOT support "ALTER ... ENABLE ROW SECURITY" on a view
-- (error 42809). Instead, daily_sales is created WITH (security_invoker =
-- true) so the underlying orders RLS still applies to whoever queries it, and
-- SELECT is granted only to `authenticated` (you, in the admin panel). The
-- public anon key cannot read your sales numbers.
-- ═══════════════════════════════════════════════════════════════════════════════

-- ── 1. payment_status column on orders ───────────────────────────────────────
alter table public.orders
  add column if not exists payment_status text
    not null default 'pending'
    check (payment_status in ('pending', 'paid', 'unpaid'));

-- ── 2. Indexes for kitchen/KOT + sales queries ───────────────────────────────
create index if not exists idx_orders_status_created
  on public.orders(status, created_at desc);

create index if not exists idx_orders_payment_status
  on public.orders(payment_status);

-- ── 3. Daily sales view (IST days; cancelled orders excluded) ────────────────
--    Dropped + recreated each run so the definition is always the final one.
drop view if exists public.daily_sales;

create view public.daily_sales
with (security_invoker = true) as
select
  (created_at at time zone 'Asia/Kolkata')::date as sale_date,
  count(*) as order_count,
  coalesce(sum(total_inr), 0) as gross_revenue,
  coalesce(sum(delivery_fee), 0) as delivery_revenue,
  coalesce(sum(total_inr) filter (where payment_method = 'cod'), 0) as cash_revenue,
  coalesce(sum(total_inr) filter (where payment_method = 'upi'), 0) as upi_revenue,
  count(*) filter (where payment_status = 'paid') as paid_count,
  count(*) filter (where payment_status = 'pending') as pending_count
from public.orders
where status <> 'cancelled'
group by 1
order by 1 desc;

-- ── 4. Access: admin panel only ───────────────────────────────────────────────
--    security_invoker already re-applies the orders RLS (only is_admin() rows
--    pass "admin read orders"), and the grants below block anon outright.
revoke all on public.daily_sales from anon;
revoke all on public.daily_sales from public;
grant select on public.daily_sales to authenticated;
grant select on public.daily_sales to service_role;
