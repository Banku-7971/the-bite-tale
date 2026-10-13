-- The Bite Tale — CUSTOMER REVIEWS (run in Supabase SQL Editor)
-- Safe to re-run. One review per customer per dish. Admins can moderate.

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

-- Everyone can read approved reviews.
drop policy if exists "public read reviews" on public.reviews;
create policy "public read reviews"
  on public.reviews for select
  using (is_approved = true);

-- Customers can always read their own reviews (for editing).
drop policy if exists "users read own reviews" on public.reviews;
create policy "users read own reviews"
  on public.reviews for select to authenticated
  using (auth.uid() = user_id);

-- Logged-in customers write their own reviews (one per dish).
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

-- Admins: read everything (incl. hidden), edit, delete.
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
