-- The purchase price lives on each batch (product_batches.unit_cost). The
-- legacy products.purchase_price column stays, unused, with its default 0.
-- Deploy together with the app that no longer sends purchase_price.

-- Keep legacy reference costs on the batches that have none.
update public.product_batches b
set unit_cost = round(p.purchase_price)::integer
from public.products p
where b.product_id = p.id
  and b.unit_cost is null
  and p.purchase_price > 0;

-- The app no longer writes the column.
revoke insert (purchase_price), update (purchase_price) on public.products from authenticated;

-- Replaced by the version below, which no longer takes p_purchase_price.
drop function public.create_product_with_stock(
  text, uuid, uuid, text, numeric, numeric, integer, integer, date, integer
);

-- Creates a product and its first batch in one transaction. p_unit_cost has a
-- default, so a client that does not send it still finds the function.
create function public.create_product_with_stock(
  p_name text,
  p_brand_id uuid,
  p_category_id uuid,
  p_description text,
  p_sale_price numeric,
  p_min_stock integer,
  p_quantity integer,
  p_expiry_date date,
  p_unit_cost integer default null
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
    name, brand_id, category_id, description, sale_price, min_stock
  )
  values (
    p_name, p_brand_id, p_category_id, p_description, p_sale_price, p_min_stock
  )
  returning id into new_id;

  -- A negative quantity or cost reaches the insert and fails the table check.
  -- Without units there is no batch, so a cost alone is not stored.
  if p_quantity <> 0 then
    insert into public.product_batches (product_id, quantity, expiry_date, unit_cost)
    values (new_id, p_quantity, p_expiry_date, p_unit_cost);
  end if;

  return new_id;
end;
$$;

revoke execute on function public.create_product_with_stock(
  text, uuid, uuid, text, numeric, integer, integer, date, integer
) from public, anon;
grant execute on function public.create_product_with_stock(
  text, uuid, uuid, text, numeric, integer, integer, date, integer
) to authenticated;
