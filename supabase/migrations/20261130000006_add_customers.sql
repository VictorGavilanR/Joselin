-- Sales module, slice 1: customers ("clientas").
-- Customers are deactivated, never deleted: sales and payments will reference
-- them (with ON DELETE RESTRICT) and their history must be kept.
-- Deploy together with the app that has the Clientas pages.

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (btrim(name) <> '' and char_length(name) <= 120),
  -- Optional fields are null when empty, never blank text.
  phone text check (btrim(phone) <> '' and char_length(phone) <= 30),
  address text check (btrim(address) <> '' and char_length(address) <= 200),
  note text check (btrim(note) <> '' and char_length(note) <= 500),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger customers_set_updated_at
before update on public.customers
for each row execute function public.set_updated_at();

alter table public.customers enable row level security;

-- No delete grant or policy: customers are deactivated, never deleted.
revoke all on public.customers from anon, authenticated;
grant select on public.customers to authenticated;
grant insert (name, phone, address, note, is_active) on public.customers to authenticated;
grant update (name, phone, address, note, is_active) on public.customers to authenticated;

create policy customers_select on public.customers
  for select to authenticated using (true);
create policy customers_insert on public.customers
  for insert to authenticated with check (true);
create policy customers_update on public.customers
  for update to authenticated using (true) with check (true);
