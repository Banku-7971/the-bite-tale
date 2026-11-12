-- ═══════════════════════════════════════════════════════════════════════════════
-- modifiers-combos.sql — Modifier groups + Combo meals for The Bite Tale
-- Run in Supabase SQL Editor → New Query → Paste → Run.
-- Idempotent: safe to re-run.
-- ═══════════════════════════════════════════════════════════════════════════════

-- ── 1. Modifier groups (e.g. "Spice Level", "Choose Sides", "Extra Toppings") ──
create table if not exists public.modifier_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 60),
  min_select int not null default 0 check (min_select >= 0),
  max_select int not null default 1 check (max_select >= 1),
  created_at timestamptz not null default now()
);

-- ── 2. Modifier options inside each group (e.g. "Mild ₹0", "Spicy ₹20") ──
create table if not exists public.modifier_options (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.modifier_groups(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  price_inr int not null default 0 check (price_inr >= 0 and price_inr <= 500),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ── 3. Link modifier groups to dishes ──
create table if not exists public.menu_item_modifier_groups (
  menu_item_id uuid not null references public.menu_items(id) on delete cascade,
  modifier_group_id uuid not null references public.modifier_groups(id) on delete cascade,
  primary key (menu_item_id, modifier_group_id)
);

-- ── 4. Combo meals (e.g. "Bowl + Drink + ₹20") ──
create table if not exists public.combo_groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  discount_inr int not null default 0 check (discount_inr >= 0 and discount_inr <= 5000),
  created_at timestamptz not null default now()
);

-- ── 5. Items inside each combo ──
create table if not exists public.combo_items (
  id uuid primary key default gen_random_uuid(),
  combo_id uuid not null references public.combo_groups(id) on delete cascade,
  menu_item_id uuid not null references public.menu_items(id) on delete cascade,
  qty int not null default 1 check (qty between 1 and 20),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ── 6. Indexes ────────────────────────────────────────────────────────────────
create index if not exists idx_modifier_options_group on public.modifier_options(group_id);
create index if not exists idx_menu_item_mods_item on public.menu_item_modifier_groups(menu_item_id);
create index if not exists idx_combo_items_combo on public.combo_items(combo_id);

-- ── 7. RLS ────────────────────────────────────────────────────────────────────
alter table public.modifier_groups enable row level security;
alter table public.modifier_options enable row level security;
alter table public.menu_item_modifier_groups enable row level security;
alter table public.combo_groups enable row level security;
alter table public.combo_items enable row level security;

-- Public can read everything menu-related (needed by shop/dish pages)
drop policy if exists "public read modifier groups" on public.modifier_groups;
drop policy if exists "public read modifier options" on public.modifier_options;
drop policy if exists "public read menu item modifier groups" on public.menu_item_modifier_groups;
drop policy if exists "public read combo groups" on public.combo_groups;
drop policy if exists "public read combo items" on public.combo_items;
create policy "public read modifier groups" on public.modifier_groups for select to anon, authenticated using (true);
create policy "public read modifier options" on public.modifier_options for select to anon, authenticated using (true);
create policy "public read menu item modifier groups" on public.menu_item_modifier_groups for select to anon, authenticated using (true);
create policy "public read combo groups" on public.combo_groups for select to anon, authenticated using (true);
create policy "public read combo items" on public.combo_items for select to anon, authenticated using (true);

-- ── 8. Helper: dish modifiers for the client ──────────────────────────────────
-- Returns { group_id, name, min_select, max_select, options: [{id, name, price}] }
-- for a given dish, ordered by sort_order.
create or replace function public.dish_modifiers(p_item_id uuid)
returns jsonb
language plpgsql
stable
set search_path = public
as $$
declare
  v_out jsonb := '[]'::jsonb;
  v_grp record;
begin
  for v_grp in
    select mg.id, mg.name, mg.min_select, mg.max_select
    from public.menu_item_modifier_groups mmg
    join public.modifier_groups mg on mg.id = mmg.modifier_group_id
    where mmg.menu_item_id = p_item_id
    order by mg.created_at
  loop
    v_out := v_out || jsonb_build_array(jsonb_build_object(
      'group_id', v_grp.id,
      'name', v_grp.name,
      'min_select', v_grp.min_select,
      'max_select', v_grp.max_select,
      'options', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'id', mo.id,
          'name', mo.name,
          'price', mo.price_inr
        ) order by mo.sort_order), '[]'::jsonb)
        from public.modifier_options mo
        where mo.group_id = v_grp.id
      )
    ));
  end loop;
  return v_out;
end;
$$;

-- The helper only reads menu tables that the public can already read, so it
-- stays open to visitors: a guest browsing a dish page must see its options.
revoke all on function public.dish_modifiers(uuid) from public;
grant execute on function public.dish_modifiers(uuid) to anon, authenticated;
