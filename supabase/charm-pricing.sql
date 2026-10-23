-- Charm pricing — The Bite Tale
-- Every menu price should end in a 9: 49, 59, 69, 89, 119, 149, 169 ...
--
-- Walks each price down to its nearest "...9" value:
--   ((price - 9) / 10) * 10 + 9
-- Postgres integer division truncates, so:
--   50 -> 49    60 -> 59    70 -> 69    90 -> 89
--   120 -> 119  150 -> 149  175 -> 169
-- Prices already ending in 9 are skipped, so this file is safe to run twice.
-- Run in Supabase SQL Editor.

update menu_items
set price_inr = ((price_inr - 9) / 10) * 10 + 9
where price_inr % 10 <> 9;

-- After it runs, confirm every row:
-- select name, price_inr from menu_items order by price_inr desc;
