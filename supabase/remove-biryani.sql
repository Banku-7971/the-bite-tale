-- The Bite Tale — remove biryani (we don't sell it)
-- Run ONCE in Supabase SQL Editor. Deletes biryani dishes + the category.
-- Past orders are untouched (order_items keeps the names).

delete from public.menu_items
where category_id in (select id from public.categories where slug = 'biryani');

delete from public.categories where slug = 'biryani';
