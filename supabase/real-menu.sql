-- The Bite Tale — REAL MENU (run in Supabase SQL Editor)
-- Replaces the placeholder menu with the actual printed menu.
-- Past orders are untouched (order_items keeps item names).
-- Run the two deletes first, then the inserts.

-- ── 1. Clear old menu ───────────────────────────────────
delete from public.menu_items;
delete from public.categories;

-- ── 2. Real categories ──────────────────────────────────
insert into public.categories (name, slug, sort_order) values
  ('The Healthy Bowls', 'bowls', 1),
  ('Sandwich & Soul', 'sandwich', 2),
  ('Pasta Affair', 'pasta', 3),
  ('Maggie Mania', 'maggie', 4);

-- ── 3. Real dishes ──────────────────────────────────────
-- is_veg follows the flyer dots (green = veg; red/blue = non-veg, incl. egg).
with c as (select slug, id from public.categories)
insert into public.menu_items (category_id, name, slug, description, price_inr, is_veg, is_bestseller, prep_time_mins, tags) values
  ((select id from c where slug='bowls'), 'Veg Loaded Bowl', 'veg-loaded-bowl', 'Crunchy veg, protein-packed bowl. Light, fresh, filling.', 50, true, false, 12, array['protein', 'healthy']),
  ((select id from c where slug='bowls'), 'Soya Egg Bowl', 'soya-egg-bowl', 'Soya chunks + egg over a wholesome base. Gym buddy approved.', 60, false, false, 12, array['protein']),
  ((select id from c where slug='bowls'), 'Egg Paneer Bowl', 'egg-paneer-bowl', 'Double protein — egg and soft paneer in one hearty bowl.', 90, false, false, 15, array['protein']),
  ((select id from c where slug='bowls'), 'Egg Chicken Bowl', 'egg-chicken-bowl', 'The full house — chicken + egg, maximum fuel.', 120, false, true, 15, array['protein', 'bestseller']),
  ((select id from c where slug='sandwich'), 'Veg Forest Sandwich', 'veg-forest-sandwich', 'Garden-fresh veg, grilled golden. Simple and crunchy.', 50, true, false, 10, array['grilled']),
  ((select id from c where slug='sandwich'), 'Exotic French Omelette Sandwich', 'exotic-french-omelette-sandwich', 'Fluffy French omelette, exotic touch, grilled bread.', 70, false, false, 12, array['grilled']),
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
  name = excluded.name,
  description = excluded.description,
  price_inr = excluded.price_inr,
  is_veg = excluded.is_veg,
  is_bestseller = excluded.is_bestseller,
  tags = excluded.tags;
