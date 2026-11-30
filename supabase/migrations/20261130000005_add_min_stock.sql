-- Low-stock alerts: an optional minimum stock per product. A product is low on
-- stock when min_stock is set and 0 < stock_quantity <= min_stock (the app
-- computes it). Deploy together with the app that sends p_min_stock.

alter table public.products
  add column min_stock integer check (min_stock >= 0);

grant insert (min_stock), update (min_stock) on public.products to authenticated;

-- Replaced by the version below, which also takes the minimum stock.
drop function public.create_product_with_stock(
  text, uuid, uuid, text, numeric, numeric, integer, date
);

-- Creates a product and its first batch in one transaction.
create function public.create_product_with_stock(
  p_name text,
  p_brand_id uuid,
  p_category_id uuid,
  p_description text,
  p_purchase_price numeric,
  p_sale_price numeric,
  p_min_stock integer,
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
  -- A negative minimum reaches the insert and fails the table check.
  insert into public.products (
    name, brand_id, category_id, description, purchase_price, sale_price, min_stock
  )
  values (
    p_name, p_brand_id, p_category_id, p_description, p_purchase_price, p_sale_price,
    p_min_stock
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
  text, uuid, uuid, text, numeric, numeric, integer, integer, date
) from public, anon;
grant execute on function public.create_product_with_stock(
  text, uuid, uuid, text, numeric, numeric, integer, integer, date
) to authenticated;
