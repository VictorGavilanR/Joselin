-- Sales module, slice 1: an optional cost per unit on each stock batch, in
-- whole CLP. Sales will keep the cost of the batches they take units from, to
-- compute earnings. Deploy together with the app that sends unit_cost.

alter table public.product_batches
  add column unit_cost integer check (unit_cost >= 0);

grant insert (unit_cost), update (unit_cost) on public.product_batches to authenticated;

-- Replaced by the version below, which also takes the first batch's cost.
drop function public.create_product_with_stock(
  text, uuid, uuid, text, numeric, numeric, integer, integer, date
);

-- Creates a product and its first batch in one transaction. p_unit_cost has a
-- default, so a client that does not send it still finds the function.
create function public.create_product_with_stock(
  p_name text,
  p_brand_id uuid,
  p_category_id uuid,
  p_description text,
  p_purchase_price numeric,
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
    name, brand_id, category_id, description, purchase_price, sale_price, min_stock
  )
  values (
    p_name, p_brand_id, p_category_id, p_description, p_purchase_price, p_sale_price,
    p_min_stock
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
  text, uuid, uuid, text, numeric, numeric, integer, integer, date, integer
) from public, anon;
grant execute on function public.create_product_with_stock(
  text, uuid, uuid, text, numeric, numeric, integer, integer, date, integer
) to authenticated;
