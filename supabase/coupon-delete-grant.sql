-- Allow admins to permanently delete coupons.
-- The "admins manage coupons" RLS policy already restricts this to admins,
-- but the table grant only covered select/insert/update.
grant delete on public.coupons to authenticated;
