-- Stage 1: optional product categories.
-- products.product_mode stays in place with its default; the app no longer uses it.

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (btrim(name) <> ''),
  created_at timestamptz not null default now()
);

alter table public.products
  add column category_id uuid references public.categories (id);

create index products_category_id_idx on public.products (category_id);

alter table public.categories enable row level security;

-- Read-only for the app: categories are managed through migrations.
revoke all on public.categories from anon, authenticated;
grant select on public.categories to authenticated;

create policy categories_select on public.categories for select to authenticated using (true);

insert into public.categories (name) values
  ('Maquillaje'),
  ('Perfumes'),
  ('Cuidado facial'),
  ('Cuidado corporal'),
  ('Cuidado capilar'),
  ('Higiene personal'),
  ('Cuidado de manos y pies'),
  ('Protección solar'),
  ('Cuidado masculino'),
  ('Niños y bebés'),
  ('Joyería'),
  ('Accesorios y bolsos'),
  ('Ropa'),
  ('Hogar'),
  ('Sets y regalos'),
  ('Otros');
