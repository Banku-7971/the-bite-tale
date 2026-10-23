-- The Bite Tale — REAL MENU (the printed flyer, verbatim)
-- Run in Supabase → SQL Editor → New Query → Paste → Run.
-- Replaces the placeholder menu (momos / rolls / kebabs) with the actual
-- flyer menu: 4 categories, 16 dishes, ₹50–₹175.
--
-- Safe to re-run (slugs conflict-update).
-- Past orders are safe: order_items keeps the item NAME and price snapshot;
-- the menu_item_id link is dropped (on delete set null).
-- Reviews on the old placeholder dishes are deleted with them (cascade).

begin;

-- ── 1. Clear the placeholder menu ──────────────────────
delete from public.menu_items;
delete from public.categories;

-- ── 2. Flyer categories (logo copy exactly) ────────────
insert into public.categories (name, slug, sort_order) values
  ('The Healthy Bowls', 'bowls', 1),
  ('Sandwich & Soul', 'sandwich', 2),
  ('Pasta Affair', 'pasta', 3),
  ('Maggie Mania', 'maggie', 4);

-- ── 3. Flyer dishes (names + prices exactly as printed) ─
-- is_veg follows the flyer dots: green = veg; red/blue = non-veg (incl. egg).
-- The "For Extra Egg +₹10 / Extra Chicken +₹20" add-on line lives in each
-- bowl's description.
with c as (select slug, id from public.categories)
insert into public.menu_items (category_id, name, slug, description, price_inr, is_veg, is_bestseller, prep_time_mins, tags) values
  ((select id from c where slug='bowls'), 'Veg Loaded Bowl', 'veg-loaded-bowl', 'Crunchy garden veg over a wholesome base. Extra egg +₹10 · extra chicken +₹20.', 50, true, false, 12, array['protein', 'healthy']),
  ((select id from c where slug='bowls'), 'Soya Egg Bowl', 'soya-egg-bowl', 'Soya chunks + egg, protein-heavy and filling. Extra egg +₹10 · extra chicken +₹20.', 60, false, false, 12, array['protein']),
  ((select id from c where slug='bowls'), 'Egg Paneer Bowl', 'egg-paneer-bowl', 'Double protein — egg and soft paneer in one bowl. Extra egg +₹10 · extra chicken +₹20.', 90, false, false, 15, array['protein']),
  ((select id from c where slug='bowls'), 'Egg Chicken Bowl', 'egg-chicken-bowl', 'The full house — chicken + egg, maximum fuel. Extra egg +₹10 · extra chicken +₹20.', 120, false, true, 15, array['protein']),
  ((select id from c where slug='sandwich'), 'Veg Forest Sandwich', 'veg-forest-sandwich', 'Garden-fresh veg, grilled golden. Simple and crunchy.', 50, true, false, 10, array['grilled']),
  ((select id from c where slug='sandwich'), 'Exotic French Omelette Sandwich', 'exotic-french-omelette-sandwich', 'Fluffy French omelette with an exotic veg touch, pressed hot.', 70, false, false, 12, array['grilled']),
  ((select id from c where slug='sandwich'), 'Egg Royale Sandwich (boiled)', 'egg-royale-sandwich', 'Classic boiled-egg sandwich, creamy and comforting.', 60, false, false, 10, array['grilled']),
  ((select id from c where slug='sandwich'), 'Chicken Ember Sandwich', 'chicken-ember-sandwich', 'Smoky chicken, bold spices, grilled crisp.', 120, false, true, 15, array['grilled', 'spicy']),
  ((select id from c where slug='sandwich'), 'Special French Omelette Creamy Chicken Delight Sandwich', 'special-french-omelette-creamy-chicken', 'Our signature — creamy French omelette loaded with chicken.', 175, false, true, 15, array['grilled', 'signature']),
  ((select id from c where slug='pasta'), 'White Sauce Veg Pasta', 'white-sauce-veg-pasta', 'Silky white sauce, crunchy veg, pure comfort.', 120, true, false, 15, array['creamy']),
  ((select id from c where slug='pasta'), 'White Sauce Non-Veg Pasta', 'white-sauce-nonveg-pasta', 'Creamy white sauce with juicy chicken pieces.', 150, false, true, 15, array['creamy']),
  ((select id from c where slug='pasta'), 'Red Sauce Veg Pasta', 'red-sauce-veg-pasta', 'Tangy tomato, herbs, garden veg. Full flavour.', 120, true, false, 15, array['spicy']),
  ((select id from c where slug='pasta'), 'Red Sauce Non-Veg Pasta', 'red-sauce-nonveg-pasta', 'Fiery red sauce tossed with chicken. Desi-Italian fix.', 150, false, false, 15, array['spicy']),
  ((select id from c where slug='maggie'), 'Veg Loaded Maggie', 'veg-loaded-maggie', 'Everyone''s 2 AM friend, loaded with veg and masala.', 50, true, false, 10, array['comfort']),
  ((select id from c where slug='maggie'), 'Korean Spicy Chili Garlic Maggie - Veg', 'korean-spicy-chili-garlic-maggie-veg', 'Sweet-heat Korean glaze, garlic crunch, veg.', 55, true, false, 12, array['spicy', 'korean']),
  ((select id from c where slug='maggie'), 'Korean Spicy Chili Garlic Maggie - Chicken', 'korean-spicy-chili-garlic-maggie-chicken', 'Sweet-heat Korean glaze with chicken. Dangerously good.', 70, false, true, 12, array['spicy', 'korean'])
on conflict (slug) do update set
  category_id = excluded.category_id,
  name = excluded.name,
  description = excluded.description,
  price_inr = excluded.price_inr,
  is_veg = excluded.is_veg,
  prep_time_mins = excluded.prep_time_mins,
  tags = excluded.tags;

-- ── 4. Flyer phone (replaces only the dummy placeholder) ─
-- +91 85840 90990 — the first number on the flyer footer.
-- If the site already shows a real phone, this leaves it alone.
do $$
begin
  if to_regclass('public.site_settings') is not null then
    update public.site_settings
       set value = '+91 8584090990'
     where key = 'phone'
       and (value = '' or value = '+91 98765 43210');
  end if;
end $$;

commit;
