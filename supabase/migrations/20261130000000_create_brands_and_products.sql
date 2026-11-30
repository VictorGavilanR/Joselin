-- Stage 1: brands and products.
-- Single-user app: public sign-up and anonymous sign-ins must stay disabled,
-- because any authenticated user gets access.

create table public.brands (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (btrim(name) <> ''),
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> ''),
  brand_id uuid not null references public.brands (id),
  description text,
  purchase_price numeric(12, 2) not null default 0 check (purchase_price >= 0),
  sale_price numeric(12, 2) not null check (sale_price >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  product_mode text not null default 'stock' check (product_mode in ('stock', 'on_demand')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index products_brand_id_idx on public.products (brand_id);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger products_set_updated_at
before update on public.products
for each row execute function public.set_updated_at();

alter table public.brands enable row level security;
alter table public.products enable row level security;

-- No delete grants or policies: products are deactivated, never deleted.
revoke all on public.brands, public.products from anon, authenticated;
grant select, insert, update on public.brands, public.products to authenticated;

create policy brands_select on public.brands for select to authenticated using (true);
create policy brands_insert on public.brands for insert to authenticated with check (true);
create policy brands_update on public.brands for update to authenticated using (true) with check (true);

create policy products_select on public.products for select to authenticated using (true);
create policy products_insert on public.products for insert to authenticated with check (true);
create policy products_update on public.products for update to authenticated using (true) with check (true);

insert into public.brands (name) values ('Ésika'), ('Avon');
