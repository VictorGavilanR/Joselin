-- Product names: length limits and a duplicate check on creation.
-- Deploy together with the app that sends p_allow_duplicate and asks before
-- saving a repeated name.

-- Lowercase, without accents and with single spaces, so "Crema  Ésika" and
-- "crema esika" compare equal. Upper and lower accented letters are both
-- translated, so it does not depend on the database's collation.
create function public.normalize_name(p_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select regexp_replace(
    lower(translate(
      btrim(p_text),
      'ÁÀÄÂÃÉÈËÊÍÌÏÎÓÒÖÔÕÚÙÜÛÑÇáàäâãéèëêíìïîóòöôõúùüûñç',
      'AAAAAEEEEIIIIOOOOOUUUUNCaaaaaeeeeiiiiooooouuuunc'
    )),
    '\s+', ' ', 'g'
  )
$$;

revoke execute on function public.normalize_name(text) from public, anon;
grant execute on function public.normalize_name(text) to authenticated;

-- Same limits as the app (src/lib/productSchema.ts). Added as NOT VALID so
-- existing rows never block the deploy; they are validated right away when
-- no row breaks them. New and updated rows are always checked.
alter table public.products
  add constraint products_name_length check (char_length(name) <= 120) not valid,
  add constraint products_description_length check (char_length(description) <= 1000) not valid;

do $$
begin
  if not exists (select 1 from public.products where char_length(name) > 120) then
    alter table public.products validate constraint products_name_length;
  end if;
  if not exists (select 1 from public.products where char_length(description) > 1000) then
    alter table public.products validate constraint products_description_length;
  end if;
end;
$$;

-- Replaced by the version below, which takes p_allow_duplicate.
drop function public.create_product_with_stock(
  text, uuid, uuid, text, numeric, integer, integer, date, integer
);

-- Creates a product and its first batch in one transaction. A product of the
-- same brand with the same name (active or deactivated, ignoring case, accents
-- and extra spaces) raises duplicate_product (SQLSTATE 23505) unless
-- p_allow_duplicate is true, so a retried save does not create it twice.
create function public.create_product_with_stock(
  p_name text,
  p_brand_id uuid,
  p_category_id uuid,
  p_description text,
  p_sale_price numeric,
  p_min_stock integer,
  p_quantity integer,
  p_expiry_date date,
  p_unit_cost integer default null,
  p_allow_duplicate boolean default false
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  new_id uuid;
begin
  -- Two saves of the same name and brand wait for each other, so the second
  -- one sees the first.
  perform pg_advisory_xact_lock(
    hashtext('product:' || p_brand_id::text || ':' || public.normalize_name(p_name))
  );

  if not p_allow_duplicate and exists (
    select 1
    from public.products
    where brand_id = p_brand_id
      and public.normalize_name(name) = public.normalize_name(p_name)
  ) then
    raise exception 'duplicate_product'
      using errcode = '23505',
            hint = 'Pass p_allow_duplicate => true to save it anyway.';
  end if;

  -- A negative minimum or a name that is too long reaches the insert and fails
  -- the table checks.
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
  text, uuid, uuid, text, numeric, integer, integer, date, integer, boolean
) from public, anon;
grant execute on function public.create_product_with_stock(
  text, uuid, uuid, text, numeric, integer, integer, date, integer, boolean
) to authenticated;
