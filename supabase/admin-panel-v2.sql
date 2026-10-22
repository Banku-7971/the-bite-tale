-- ═══════════════════════════════════════════════════════════════════════
-- The Bite Tale — ADMIN PANEL v2 MIGRATION
-- Run in Supabase → SQL Editor → New Query → Paste → Run.
-- Safe to re-run (every statement is idempotent).
--
-- Adds:
--   1. page_views  — first-party website tracking (no third-party cookies)
--   2. track_page_view()   — the write path (anon, rate-limited)
--   3. admin_analytics()   — the read path (admins only, one round trip)
--   4. site_settings keys  — accepting_orders / closed_note
-- ═══════════════════════════════════════════════════════════════════════

-- ── 1. Page views ─────────────────────────────────────────────────────
create table if not exists public.page_views (
  id uuid primary key default gen_random_uuid(),
  path text not null,
  referrer text,
  source text not null default 'direct',
  visitor_id text not null,
  session_id text not null,
  device text not null default 'desktop',
  is_new_visitor boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists page_views_created_idx
  on public.page_views (created_at desc);
create index if not exists page_views_visitor_idx
  on public.page_views (visitor_id, created_at desc);
create index if not exists page_views_path_idx
  on public.page_views (path, created_at desc);
create index if not exists page_views_session_idx
  on public.page_views (session_id);

alter table public.page_views enable row level security;

-- Nobody but an admin may read the traffic log.
drop policy if exists "admin read page views" on public.page_views;
create policy "admin read page views"
  on public.page_views for select to authenticated
  using (public.is_admin());

-- No insert policy on purpose: rows arrive through track_page_view() only.

-- ── 2. track_page_view() — the write path ─────────────────────────────
-- SECURITY DEFINER so it can write while the caller is anonymous (the
-- proxy has no user session). Rate limited per visitor so nobody can
-- flood the table and poison the analytics.
create or replace function public.track_page_view(
  p_path text,
  p_referrer text,
  p_source text,
  p_visitor_id text,
  p_session_id text,
  p_device text,
  p_is_new_visitor boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hits int;
begin
  -- Shape checks.
  if p_path is null or char_length(p_path) < 1 or char_length(p_path) > 300 then
    return;
  end if;
  if p_visitor_id is null or char_length(p_visitor_id) < 8 or char_length(p_visitor_id) > 64 then
    return;
  end if;
  if p_session_id is null or char_length(p_session_id) < 8 or char_length(p_session_id) > 64 then
    return;
  end if;

  -- Per-visitor flood cap: 300 views per hour is far above real humans.
  select count(*) into v_hits
    from public.page_views
   where visitor_id = p_visitor_id
     and created_at > now() - interval '1 hour';

  if v_hits >= 300 then
    return;
  end if;

  insert into public.page_views
    (path, referrer, source, visitor_id, session_id, device, is_new_visitor)
  values
    (left(p_path, 300),
     case when p_referrer is null then null else left(p_referrer, 300) end,
     left(coalesce(nullif(p_source, ''), 'direct'), 40),
     left(p_visitor_id, 64),
     left(p_session_id, 64),
     left(coalesce(nullif(p_device, ''), 'desktop'), 20),
     coalesce(p_is_new_visitor, false));
end;
$$;

revoke all on function public.track_page_view(text,text,text,text,text,text,boolean) from public;
grant execute on function public.track_page_view(text,text,text,text,text,text,boolean) to anon, authenticated;

-- ── 3. admin_analytics() — the read path ─────────────────────────────
-- One round trip for the whole dashboard. Days are bucketed in IST
-- (Asia/Kolkata) because "today's revenue" has to mean the kitchen's
-- today, not UTC's.
create or replace function public.admin_analytics(p_days int default 14)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_days int := greatest(1, least(coalesce(p_days, 14), 90));
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_start timestamptz := ((v_today - (v_days - 1))::timestamp) at time zone 'Asia/Kolkata';
  v_today_start timestamptz := (v_today::timestamp) at time zone 'Asia/Kolkata';
begin
  if not public.is_admin() then
    raise exception 'not_allowed' using errcode = 'P0001';
  end if;

  -- Returned as a single expression so the CTEs stay inside a plain
  -- sub-select (no INTO + WITH combination to trip over).
  return (
    with days as (
      select gs::date as day
      from generate_series(v_today - (v_days - 1), v_today, interval '1 day') gs
    ),
    traffic as (
      select ((created_at at time zone 'Asia/Kolkata')::date) as day,
             count(distinct visitor_id) as visitors,
             count(*) as views,
             count(distinct session_id) as sessions
        from public.page_views
       where created_at >= v_start
       group by 1
    ),
    sales as (
      select ((created_at at time zone 'Asia/Kolkata')::date) as day,
             count(*) as orders,
             coalesce(sum(total_inr + delivery_fee), 0) as revenue,
             count(*) filter (where status = 'delivered') as delivered,
             count(*) filter (where status = 'cancelled') as cancelled
        from public.orders
       where created_at >= v_start
       group by 1
    )
    select jsonb_build_object(
      'totals', jsonb_build_object(
        'visitors', coalesce((select count(distinct visitor_id) from public.page_views where created_at >= v_start), 0),
        'views', coalesce((select count(*) from public.page_views where created_at >= v_start), 0),
        'sessions', coalesce((select count(distinct session_id) from public.page_views where created_at >= v_start), 0),
        'orders', coalesce((select count(*) from public.orders where created_at >= v_start), 0),
        'revenue', coalesce((select sum(total_inr + delivery_fee) from public.orders where created_at >= v_start), 0),
        'delivered', coalesce((select count(*) from public.orders where created_at >= v_start and status = 'delivered'), 0),
        'cancelled', coalesce((select count(*) from public.orders where created_at >= v_start and status = 'cancelled'), 0),
        'aov', coalesce((select round(avg(total_inr + delivery_fee)) from public.orders where created_at >= v_start), 0)
      ),
      'today', jsonb_build_object(
        'visitors', coalesce((select count(distinct visitor_id) from public.page_views where created_at >= v_today_start), 0),
        'views', coalesce((select count(*) from public.page_views where created_at >= v_today_start), 0),
        'orders', coalesce((select count(*) from public.orders where created_at >= v_today_start), 0),
        'revenue', coalesce((select sum(total_inr + delivery_fee) from public.orders where created_at >= v_today_start), 0)
      ),
      'live', coalesce((
        select jsonb_build_object(
          'visitors', count(distinct visitor_id),
          'pages', count(*)
        ) from public.page_views
        where created_at > now() - interval '5 minutes'
      ), '{}'::jsonb),
      'series', coalesce((
        select jsonb_agg(jsonb_build_object(
          'day', d.day,
          'visitors', coalesce(t.visitors, 0),
          'views', coalesce(t.views, 0),
          'sessions', coalesce(t.sessions, 0),
          'orders', coalesce(s.orders, 0),
          'revenue', coalesce(s.revenue, 0),
          'delivered', coalesce(s.delivered, 0),
          'cancelled', coalesce(s.cancelled, 0)
        ) order by d.day)
        from days d
        left join traffic t on t.day = d.day
        left join sales s on s.day = d.day
      ), '[]'::jsonb),
      'sources', coalesce((
        select jsonb_agg(jsonb_build_object('source', source, 'views', views, 'visitors', visitors) order by views desc)
        from (
          select source,
                 count(*) as views,
                 count(distinct visitor_id) as visitors
            from public.page_views
           where created_at >= v_start
           group by source
           order by views desc
           limit 8
        ) s
      ), '[]'::jsonb),
      'pages', coalesce((
        select jsonb_agg(jsonb_build_object('path', path, 'views', views, 'visitors', visitors) order by views desc)
        from (
          select path,
                 count(*) as views,
                 count(distinct visitor_id) as visitors
            from public.page_views
           where created_at >= v_start
           group by path
           order by views desc
           limit 12
        ) p
      ), '[]'::jsonb),
      'devices', coalesce((
        select jsonb_agg(jsonb_build_object('device', device, 'views', views) order by views desc)
        from (
          select device, count(*) as views
            from public.page_views
           where created_at >= v_start
           group by device
        ) d
      ), '[]'::jsonb),
      'hours', coalesce((
        select jsonb_agg(jsonb_build_object('hour', hour, 'orders', orders) order by hour)
        from (
          select extract(hour from created_at at time zone 'Asia/Kolkata')::int as hour,
                 count(*) as orders
            from public.orders
           where created_at >= v_start
           group by 1
        ) h
      ), '[]'::jsonb),
      'dishes', coalesce((
        select jsonb_agg(jsonb_build_object('name', item_name, 'qty', qty, 'revenue', revenue) order by qty desc)
        from (
          select oi.item_name,
                 sum(oi.qty)::int as qty,
                 sum(oi.qty * oi.unit_price_inr)::int as revenue
            from public.order_items oi
            join public.orders o on o.id = oi.order_id
           where o.created_at >= v_start
           group by oi.item_name
           order by 2 desc
           limit 8
        ) dd
      ), '[]'::jsonb)
    )
  );
end;
$$;

revoke all on function public.admin_analytics(int) from public;
grant execute on function public.admin_analytics(int) to authenticated;

-- ── 4. Kitchen status (global accept / pause orders) ─────────────────
insert into public.site_settings (key, value) values
  ('accepting_orders', 'true'),
  ('closed_note', '')
on conflict (key) do nothing;

-- ═══════════════════════════════════════════════════════════════════════
-- DONE. The admin panel reads traffic through admin_analytics() — if that
-- function is missing the dashboard shows an empty state instead of
-- crashing, and the rest of the panel keeps working.
-- ═══════════════════════════════════════════════════════════════════════
