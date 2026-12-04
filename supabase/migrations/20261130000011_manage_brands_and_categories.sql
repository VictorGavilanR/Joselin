-- Brands and categories are created from the app ("Nueva marca" in the product
-- form, the "Categorías" screen), and categories can be renamed. Neither is
-- deleted from the app. Deploy together with the app that uses it.
-- Requires public.normalize_name (20261130000010_add_product_name_rules.sql).

-- One name per brand and per category, ignoring case, accents and extra spaces.
-- The deploy fails here if two existing names already match: rename one first.
create unique index brands_name_normalized_key
  on public.brands (public.normalize_name(name));
create unique index categories_name_normalized_key
  on public.categories (public.normalize_name(name));

-- Same limit as the app (src/lib/catalogSchema.ts). NOT VALID so existing rows
-- never block the deploy; validated right away when no row breaks it.
alter table public.brands
  add constraint brands_name_length check (char_length(name) <= 60) not valid;
alter table public.categories
  add constraint categories_name_length check (char_length(name) <= 60) not valid;

do $$
begin
  if not exists (select 1 from public.brands where char_length(name) > 60) then
    alter table public.brands validate constraint brands_name_length;
  end if;
  if not exists (select 1 from public.categories where char_length(name) > 60) then
    alter table public.categories validate constraint categories_name_length;
  end if;
end;
$$;

-- Brands: select, insert and update are already granted to authenticated, with
-- their policies (20261130000000). Nothing changes there.

-- Categories: the app may now add them and change their name. Still no delete.
grant insert (name), update (name) on public.categories to authenticated;

create policy categories_insert on public.categories
  for insert to authenticated with check (true);
create policy categories_update on public.categories
  for update to authenticated using (true) with check (true);
