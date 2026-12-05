-- Sales, delivery 1 of the redesign: every new sale has a customer, stock
-- items may say which batches their units come from, and a sale can be paid in
-- full, paid in part or left unpaid with an approximate collection date.
-- Deploy together with the app whose "Nueva venta" sends p_payment_status.
--
-- create_sale is replaced: the old signature (with p_paid_at_once) is dropped,
-- so an older app gets an error instead of writing sales without a customer.

-- Approximate date to collect what is still owed. Null when paid at once.
alter table public.sales add column due_date date;

comment on column public.sales.due_date is
  'Approximate date to collect what is still owed; null when the sale was paid at once.';

-- New sales always have a customer. NOT VALID: older sales paid at once without
-- a customer stay as they are; only new and updated rows are checked.
alter table public.sales
  add constraint sales_customer_required check (customer_id is not null) not valid;

-- A sale paid at once owes nothing, so it has nothing to collect.
alter table public.sales
  add constraint sales_due_date_unpaid check (not paid_at_once or due_date is null);

drop function public.create_sale(uuid, text, integer, boolean, text, text, jsonb);

-- Records a sale with its items, deducts the stock items from their batches
-- and records what was paid. All of it or nothing. Returns the sale's id.
--
-- p_payment_status:
--   'paid'    the whole total now: one payment of the total (when above 0),
--             p_payment_method required when the total is above 0;
--   'partial' p_paid_amount now (0 < amount < total), p_payment_method and
--             p_due_date required: one payment of that amount;
--   'unpaid'  nothing now, p_due_date required: no payment.
-- p_paid_amount is read only for 'partial'; p_payment_method is not read for
-- 'unpaid'. p_due_date is not stored for 'paid'. The due date may be today or
-- later; one day back is tolerated because "today" on the device may already
-- be "yesterday" for the server's time zone (UTC).
--
-- p_items is a JSON array of objects:
--   { "product_id": uuid, "kind": "stock" | "on_order", "quantity": integer > 0,
--     "unit_price": integer >= 0, "unit_cost": integer >= 0 | null,
--     "batches": [{ "batch_id": uuid, "quantity": integer > 0 }] | null }
-- unit_cost is read for on-order items only. batches is for stock items only:
-- the units taken from each batch, which must belong to the product, appear
-- once each and add up to the item's quantity. Without it the item takes its
-- units nearest expiry first (batches without expiry last). Totals are
-- computed here; the client never sends them.
--
-- Errors (message, SQLSTATE):
--   not_authenticated (42501),
--   no_items / invalid_item / invalid_discount / invalid_amount /
--   invalid_note / invalid_payment_status / payment_method_required /
--   invalid_paid_amount / due_date_required / invalid_due_date (22023),
--   invalid_batch_split (22023, detail: product name),
--   customer_required, customer_inactive, product_inactive (detail: product
--   name), not_enough_stock (detail: product name, hint: units available),
--   not_enough_batch_stock (detail: product name, hint: units left in that
--   batch) (P0001),
--   customer_not_found / product_not_found (P0002),
--   batch_not_found (P0002, detail: product name).
--
-- Security definer, like delete_product: the app has no write grants on these
-- tables, so this is the only way to create a sale, and it cannot write stock
-- or totals on its own. It bypasses RLS: today every policy lets any
-- authenticated user see and change every row. If policies ever restrict rows
-- per user, check them here too.
create function public.create_sale(
  p_customer_id uuid,
  p_discount_type text,
  p_discount_value integer,
  p_payment_status text,
  p_paid_amount integer,
  p_payment_method text,
  p_due_date date,
  p_note text,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  max_amount constant bigint := 2147483647;
  max_items constant integer := 100;
  max_batches constant integer := 100;
  uuid_pattern constant text :=
    '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
  item jsonb;
  item_index integer;
  item_kind text;
  item_quantity integer;
  item_price integer;
  item_cost integer;
  item_id uuid;
  item_product_id uuid;
  item_product_name text;
  split jsonb;
  split_sum bigint;
  split_quantity numeric;
  product record;
  batch record;
  needed integer;
  taken integer;
  available integer;
  sale_subtotal bigint := 0;
  discount bigint;
  sale_total bigint;
  new_sale_id uuid;
  clean_note text := nullif(btrim(p_note), '');
  customer_active boolean;
  paid_now bigint;
  -- An item's numbers, read only when the JSON value is a number.
  raw_quantity numeric;
  raw_price numeric;
  raw_cost numeric;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'no_items' using errcode = '22023';
  end if;
  if jsonb_array_length(p_items) > max_items then
    raise exception 'invalid_item' using errcode = '22023', detail = 'too many items';
  end if;

  -- Shape of every item, before anything is locked or written.
  for item, item_index in
    select value, ordinality::integer from jsonb_array_elements(p_items) with ordinality
  loop
    if jsonb_typeof(item) <> 'object' then
      raise exception 'invalid_item' using errcode = '22023', detail = format('item %s', item_index);
    end if;

    -- CASE keeps each cast behind its type check.
    raw_quantity := case when jsonb_typeof(item -> 'quantity') = 'number'
      then (item ->> 'quantity')::numeric end;
    raw_price := case when jsonb_typeof(item -> 'unit_price') = 'number'
      then (item ->> 'unit_price')::numeric end;
    raw_cost := case when jsonb_typeof(item -> 'unit_cost') = 'number'
      then (item ->> 'unit_cost')::numeric end;

    -- Whole numbers only: 1.5 or "1" are refused.
    if coalesce(jsonb_typeof(item -> 'product_id'), '') <> 'string'
      or (item ->> 'product_id') !~* uuid_pattern
      or coalesce(item ->> 'kind', '') not in ('stock', 'on_order')
      or raw_quantity is null or raw_quantity <> trunc(raw_quantity)
      or raw_quantity not between 1 and max_amount
      or raw_price is null or raw_price <> trunc(raw_price)
      or raw_price not between 0 and max_amount
      or (
        item ->> 'kind' = 'on_order'
        and coalesce(jsonb_typeof(item -> 'unit_cost'), 'null') <> 'null'
        and (raw_cost is null or raw_cost <> trunc(raw_cost) or raw_cost not between 0 and max_amount)
      )
      -- A batch split belongs to stock items only, and is an array.
      or (
        coalesce(jsonb_typeof(item -> 'batches'), 'null') <> 'null'
        and (item ->> 'kind' <> 'stock' or jsonb_typeof(item -> 'batches') <> 'array')
      )
    then
      raise exception 'invalid_item' using errcode = '22023', detail = format('item %s', item_index);
    end if;

    sale_subtotal := sale_subtotal + raw_quantity::bigint * raw_price::bigint;
  end loop;

  if sale_subtotal > max_amount then
    raise exception 'invalid_amount' using errcode = '22023', detail = 'subtotal too large';
  end if;

  -- Discount: percentages are rounded to whole CLP, half up.
  if p_discount_type = 'none' and coalesce(p_discount_value, 0) = 0 then
    discount := 0;
  elsif p_discount_type = 'amount' and p_discount_value >= 0 then
    discount := p_discount_value;
  elsif p_discount_type = 'percent' and p_discount_value between 0 and 100 then
    discount := round(sale_subtotal * p_discount_value / 100.0);
  else
    raise exception 'invalid_discount' using errcode = '22023';
  end if;
  discount := least(discount, sale_subtotal);
  sale_total := sale_subtotal - discount;

  if char_length(clean_note) > 500 then
    raise exception 'invalid_note' using errcode = '22023';
  end if;

  -- Payment.
  if coalesce(p_payment_status, '') not in ('paid', 'partial', 'unpaid') then
    raise exception 'invalid_payment_status' using errcode = '22023';
  end if;

  if p_payment_status = 'paid' then
    paid_now := sale_total;
  elsif p_payment_status = 'partial' then
    if p_paid_amount is null or p_paid_amount <= 0 or p_paid_amount >= sale_total then
      raise exception 'invalid_paid_amount' using errcode = '22023';
    end if;
    paid_now := p_paid_amount;
  else
    paid_now := 0;
  end if;

  if paid_now > 0 and coalesce(p_payment_method, '') not in ('efectivo', 'transferencia') then
    raise exception 'payment_method_required' using errcode = '22023';
  end if;

  if p_payment_status <> 'paid' then
    if p_due_date is null then
      raise exception 'due_date_required' using errcode = '22023';
    end if;
    if p_due_date < current_date - 1 or p_due_date > date '2100-12-31' then
      raise exception 'invalid_due_date' using errcode = '22023';
    end if;
  end if;

  -- Every sale belongs to a customer.
  if p_customer_id is null then
    raise exception 'customer_required' using errcode = 'P0001';
  end if;

  -- Key share: the customer cannot be deleted while this sale is written.
  select is_active into customer_active
  from public.customers where id = p_customer_id for key share;
  if not found then
    raise exception 'customer_not_found' using errcode = 'P0002';
  end if;
  if not customer_active then
    raise exception 'customer_inactive' using errcode = 'P0001';
  end if;

  -- Locks: products first, then batches, each in id order. delete_product
  -- also locks the product before its batches, so they cannot deadlock.
  for product in
    select p.id, p.name, p.is_active
    from public.products p
    where p.id in (select (value ->> 'product_id')::uuid from jsonb_array_elements(p_items))
    order by p.id
    for no key update
  loop
    if not product.is_active then
      raise exception 'product_inactive' using errcode = 'P0001', detail = product.name;
    end if;
  end loop;

  if (
    select count(distinct (value ->> 'product_id')::uuid) from jsonb_array_elements(p_items)
  ) <> (
    select count(*) from public.products
    where id in (select (value ->> 'product_id')::uuid from jsonb_array_elements(p_items))
  ) then
    raise exception 'product_not_found' using errcode = 'P0002';
  end if;

  perform 1
  from public.product_batches
  where product_id in (
    select (value ->> 'product_id')::uuid
    from jsonb_array_elements(p_items)
    where value ->> 'kind' = 'stock'
  )
  order by id
  for update;

  -- Shape of every batch split, now that product names can be reported.
  for item, item_index in
    select value, ordinality::integer from jsonb_array_elements(p_items) with ordinality
  loop
    continue when coalesce(jsonb_typeof(item -> 'batches'), 'null') = 'null';

    item_product_name := (
      select name from public.products where id = (item ->> 'product_id')::uuid
    );

    if jsonb_array_length(item -> 'batches') = 0
      or jsonb_array_length(item -> 'batches') > max_batches
    then
      raise exception 'invalid_batch_split' using errcode = '22023', detail = item_product_name;
    end if;

    split_sum := 0;
    for split in select value from jsonb_array_elements(item -> 'batches')
    loop
      split_quantity := case when jsonb_typeof(split -> 'quantity') = 'number'
        then (split ->> 'quantity')::numeric end;

      if jsonb_typeof(split) <> 'object'
        or coalesce(jsonb_typeof(split -> 'batch_id'), '') <> 'string'
        or (split ->> 'batch_id') !~* uuid_pattern
        or split_quantity is null or split_quantity <> trunc(split_quantity)
        or split_quantity not between 1 and max_amount
      then
        raise exception 'invalid_batch_split' using errcode = '22023', detail = item_product_name;
      end if;

      split_sum := split_sum + split_quantity::bigint;
    end loop;

    -- Each batch once, and the units add up to the item's quantity.
    if split_sum <> (item ->> 'quantity')::bigint
      or (
        select count(distinct (value ->> 'batch_id')::uuid)
        from jsonb_array_elements(item -> 'batches')
      ) <> jsonb_array_length(item -> 'batches')
    then
      raise exception 'invalid_batch_split' using errcode = '22023', detail = item_product_name;
    end if;
  end loop;

  insert into public.sales (
    customer_id, subtotal, discount_type, discount_value, discount_amount, total,
    paid_at_once, due_date, note
  )
  values (
    p_customer_id, sale_subtotal, p_discount_type, coalesce(p_discount_value, 0), discount,
    sale_total, p_payment_status = 'paid',
    case when p_payment_status <> 'paid' then p_due_date end,
    clean_note
  )
  returning id into new_sale_id;

  for item, item_index in
    select value, ordinality::integer from jsonb_array_elements(p_items) with ordinality
  loop
    item_kind := item ->> 'kind';
    item_quantity := (item ->> 'quantity')::integer;
    item_price := (item ->> 'unit_price')::integer;
    item_cost := case when item_kind = 'on_order' then (item ->> 'unit_cost')::integer end;
    item_product_id := (item ->> 'product_id')::uuid;

    if item_kind = 'stock' then
      item_product_name := (select name from public.products where id = item_product_id);

      -- Batches are already locked; earlier items of this sale are already
      -- deducted from them.
      select coalesce(sum(quantity), 0) into available
      from public.product_batches
      where product_id = item_product_id;

      if available < item_quantity then
        raise exception 'not_enough_stock'
          using errcode = 'P0001', detail = item_product_name, hint = available::text;
      end if;
    end if;

    insert into public.sale_items (
      sale_id, product_id, kind, quantity, unit_price, line_total, unit_cost, delivered, position
    )
    values (
      new_sale_id, item_product_id, item_kind, item_quantity, item_price,
      item_quantity * item_price, item_cost,
      case when item_kind = 'on_order' then false end,
      item_index - 1
    )
    returning id into item_id;

    if item_kind = 'stock' and coalesce(jsonb_typeof(item -> 'batches'), 'null') = 'array' then
      -- The batches chosen in the app.
      for split in select value from jsonb_array_elements(item -> 'batches')
      loop
        taken := (split ->> 'quantity')::integer;

        select b.id, b.quantity, b.unit_cost into batch
        from public.product_batches b
        where b.id = (split ->> 'batch_id')::uuid and b.product_id = item_product_id;

        if not found then
          raise exception 'batch_not_found' using errcode = 'P0002', detail = item_product_name;
        end if;
        if batch.quantity < taken then
          raise exception 'not_enough_batch_stock'
            using errcode = 'P0001', detail = item_product_name, hint = batch.quantity::text;
        end if;

        -- The sync trigger keeps products.stock_quantity equal to the sum.
        update public.product_batches set quantity = quantity - taken where id = batch.id;

        insert into public.sale_item_batches (sale_item_id, batch_id, quantity, unit_cost)
        values (item_id, batch.id, taken, batch.unit_cost);
      end loop;
    elsif item_kind = 'stock' then
      needed := item_quantity;

      -- FEFO: nearest expiry first, batches without expiry last, then oldest.
      for batch in
        select b.id, b.quantity, b.unit_cost
        from public.product_batches b
        where b.product_id = item_product_id and b.quantity > 0
        order by b.expiry_date asc nulls last, b.created_at, b.id
      loop
        exit when needed = 0;
        taken := least(needed, batch.quantity);

        update public.product_batches set quantity = quantity - taken where id = batch.id;

        insert into public.sale_item_batches (sale_item_id, batch_id, quantity, unit_cost)
        values (item_id, batch.id, taken, batch.unit_cost);

        needed := needed - taken;
      end loop;
    end if;
  end loop;

  -- What was paid now belongs to the customer's balance and to this sale.
  if paid_now > 0 then
    insert into public.payments (customer_id, sale_id, kind, amount, method)
    values (p_customer_id, new_sale_id, 'payment', paid_now, p_payment_method);
  end if;

  return new_sale_id;
end;
$$;

revoke execute on function public.create_sale(
  uuid, text, integer, text, integer, text, date, text, jsonb
) from public, anon;
grant execute on function public.create_sale(
  uuid, text, integer, text, integer, text, date, text, jsonb
) to authenticated;
