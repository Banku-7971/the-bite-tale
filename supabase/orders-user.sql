-- The Bite Tale — link orders to accounts (run in Supabase SQL Editor)
-- Lets logged-in customers' orders carry their user id.
-- Old guest rows keep user_id NULL. Safe to re-run.

alter table public.orders
  add column if not exists user_id uuid references auth.users(id) on delete set null;
