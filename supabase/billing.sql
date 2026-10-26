-- ═══════════════════════════════════════════════════════════════════════════════
-- billing.sql — Payment status + daily sales for The Bite Tale
-- Run in Supabase SQL Editor → New Query → Paste → Run.
-- Idempotent: safe to re-run.
-- ═══════════════════════════════════════════════════════════════════════════════

-- ── 1. payment_status column on orders ───────────────────────────────────────
alter table public.orders
  add column if not exists payment_status text
    not null default 'pending'
    check (payment_status in ('pending', 'paid', 'unpaid'));

-- ── 2. Index for kitchen/KOT queries ─────────────────────────────────────────
create index if not exists idx_orders_status_created
  on public.orders(status, created_at desc);

create index if not exists idx_orders_payment_status
  on public.orders(payment_status);

-- ── 3. Server action: mark payment paid/unpaid ───────────────────────────────
-- Done in TypeScript (src/app/admin67/(panel)/orders/actions.ts)
-- via updateOrderPaymentStatus(). See that file.

-- ── 4. Daily sales view (convenience for reports) ────────────────────────────
create or replace view public.daily_sales as
select
  date(created_at at time zone 'Asia/Kolkata') as sale_date,
  count(*) as order_count,
  coalesce(sum(total_inr), 0) as gross_revenue,
  coalesce(sum(delivery_fee), 0) as delivery_revenue,
  coalesce(sum(total_inr) filter (where payment_method = 'cod'), 0) as cash_revenue,
  coalesce(sum(total_inr) filter (where payment_method = 'upi'), 0) as upi_revenue,
  coalesce(count(*) filter (where payment_status = 'paid'), 0) as paid_count,
  coalesce(count(*) filter (where payment_status = 'pending'), 0) as pending_count
from public.orders
where status <> 'cancelled'
group by 1
order by 1 desc;

-- ── 5. RLS on the view ───────────────────────────────────────────────────────
alter table public.daily_sales enable row level security;

create policy "public read daily_sales"
  on public.daily_sales for select to anon, authenticated using (true);
