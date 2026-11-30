-- Stock batches: units of one product can have different expiry dates.
-- products.stock_quantity becomes the sum of its batches and is no longer
-- writable by the app, so this migration and the updated app go together.

create table public.product_batches (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id),
  quantity integer not null check (quantity >= 0),
  expiry_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index product_batches_product_id_idx on public.product_batches (product_id);

create trigger product_batches_set_updated_at
before update on public.product_batches
for each row execute function public.set_updated_at();

alter table public.product_batches enable row level security;

-- No delete grant or policy: an emptied batch keeps quantity 0.
revoke all on public.product_batches from anon, authenticated;
grant select on public.product_batches to authenticated;
grant insert (product_id, quantity, expiry_date) on public.product_batches to authenticated;
grant update (quantity, expiry_date) on public.product_batches to authenticated;

create policy product_batches_select on public.product_batches
  for select to authenticated using (true);
create policy product_batches_insert on public.product_batches
  for insert to authenticated with check (true);
create policy product_batches_update on public.product_batches
  for update to authenticated using (true) with check (true);

-- Existing stock becomes one batch without expiry date. This runs before the
-- sync trigger exists, so the product rows are left untouched.
insert into public.product_batches (product_id, quantity)
select id, stock_quantity from public.products where stock_quantity > 0;

-- Security definer: the app cannot write products.stock_quantity itself.
create function public.sync_product_stock()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_id uuid;
begin
  foreach target_id in array
    case tg_op
      when 'INSERT' then array[new.product_id]
      when 'DELETE' then array[old.product_id]
      else array[old.product_id, new.product_id]
    end
  loop
    -- Lock first, so that the sum below sees batches committed by a concurrent
    -- write to the same product.
    perform 1 from public.products where id = target_id for no key update;

    update public.products
    set stock_quantity = (
      select coalesce(sum(quantity), 0)
      from public.product_batches
      where product_id = target_id
    )
    where id = target_id;
  end loop;

  return null;
end;
$$;

revoke execute on function public.sync_product_stock() from public, anon, authenticated;

create trigger product_batches_sync_stock
after insert or update or delete on public.product_batches
for each row execute function public.sync_product_stock();

-- Column grants: every column the app could write before, except stock_quantity.
revoke insert, update on public.products from authenticated;
grant insert (
  name, brand_id, category_id, description, purchase_price, sale_price,
  product_mode, is_active
) on public.products to authenticated;
grant update (
  name, brand_id, category_id, description, purchase_price, sale_price,
  product_mode, is_active
) on public.products to authenticated;

-- Creates a product and its first batch in one transaction.
create function public.create_product_with_stock(
  p_name text,
  p_brand_id uuid,
  p_category_id uuid,
  p_description text,
  p_purchase_price numeric,
  p_sale_price numeric,
  p_quantity integer,
  p_expiry_date date
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_id uuid;
begin
  insert into public.products (
    name, brand_id, category_id, description, purchase_price, sale_price
  )
  values (
    p_name, p_brand_id, p_category_id, p_description, p_purchase_price, p_sale_price
  )
  returning id into new_id;

  -- A negative quantity reaches the insert and fails the table check.
  if p_quantity <> 0 then
    insert into public.product_batches (product_id, quantity, expiry_date)
    values (new_id, p_quantity, p_expiry_date);
  end if;

  return new_id;
end;
$$;

revoke execute on function public.create_product_with_stock(
  text, uuid, uuid, text, numeric, numeric, integer, date
) from public, anon;
grant execute on function public.create_product_with_stock(
  text, uuid, uuid, text, numeric, numeric, integer, date
) to authenticated;
