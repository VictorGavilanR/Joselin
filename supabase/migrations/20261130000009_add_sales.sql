-- Sales module, slice 2: sales, their items, the batches each stock item took
-- units from, and payments. Deploy together with the app that has the Ventas
-- pages.
--
-- The app only reads these tables. Every sale is written by create_sale, which
-- checks every rule on the server, deducts stock and records the payment in
-- one transaction.
--
-- History is never deleted: sales are voided (voided_at, slice 3), and every
-- foreign key below uses the default NO ACTION (not deferrable), so deleting a
-- product, batch or customer that a sale uses fails (see delete_product).
--
-- Amounts are whole CLP (integer). Earnings and cash can be computed with or
-- without a customer:
--   - revenue of a sale: sales.total (voided sales excluded);
--   - cost of a stock item: sum(sale_item_batches.quantity * unit_cost);
--   - cost of an on-order item: sale_items.quantity * sale_items.unit_cost;
--   - cash received: payments of kind 'payment' minus those of kind 'refund';
--   - balance of a customer: totals of her non-voided sales
--     - her payments + her refunds.

create table public.sales (
  id uuid primary key default gen_random_uuid(),
  -- Optional only when the sale was paid in full at once.
  customer_id uuid references public.customers (id),
  sold_at timestamptz not null default now(),
  -- Sum of the items, before the discount.
  subtotal integer not null check (subtotal >= 0),
  discount_type text not null check (discount_type in ('none', 'amount', 'percent')),
  -- What was typed: CLP for 'amount', 0 to 100 for 'percent', 0 for 'none'.
  discount_value integer not null check (discount_value >= 0),
  -- The discount applied in CLP, never more than the subtotal.
  discount_amount integer not null check (discount_amount >= 0),
  total integer not null check (total >= 0),
  -- The whole total was paid when the sale was made.
  paid_at_once boolean not null,
  note text check (btrim(note) <> '' and char_length(note) <= 500),
  -- Slice 3: a voided sale is kept, but no longer counts.
  voided_at timestamptz,
  created_at timestamptz not null default now(),
  check (discount_amount <= subtotal and total = subtotal - discount_amount),
  check (
    case discount_type
      when 'none' then discount_value = 0
      when 'percent' then discount_value <= 100
      else true
    end
  ),
  -- A balance can only be owed by someone.
  check (paid_at_once or customer_id is not null)
);

create index sales_customer_id_idx on public.sales (customer_id);
create index sales_sold_at_idx on public.sales (sold_at desc);

create table public.sale_items (
  id uuid primary key default gen_random_uuid(),
  sale_id uuid not null references public.sales (id),
  product_id uuid not null references public.products (id),
  -- 'stock' takes units from the batches; 'on_order' never touches stock.
  kind text not null check (kind in ('stock', 'on_order')),
  quantity integer not null check (quantity > 0),
  -- Price of one unit applied at the moment of the sale.
  unit_price integer not null check (unit_price >= 0),
  line_total integer not null check (line_total = quantity * unit_price),
  -- On-order items only: the purchase cost of one unit, when known. Stock
  -- items take their cost from sale_item_batches.
  unit_cost integer check (unit_cost >= 0),
  -- On-order items only ("Entregado"); null for stock items.
  delivered boolean,
  -- Screen order of the items.
  position integer not null check (position >= 0),
  check (kind = 'on_order' or unit_cost is null),
  check ((kind = 'on_order') = (delivered is not null))
);

create index sale_items_sale_id_idx on public.sale_items (sale_id);
create index sale_items_product_id_idx on public.sale_items (product_id);

-- Units a stock item took from each batch, so that voiding the sale can
-- return them to the same batches.
create table public.sale_item_batches (
  id uuid primary key default gen_random_uuid(),
  sale_item_id uuid not null references public.sale_items (id),
  batch_id uuid not null references public.product_batches (id),
  quantity integer not null check (quantity > 0),
  -- The batch's cost of one unit at the moment of the sale; null if unknown.
  unit_cost integer check (unit_cost >= 0),
  unique (sale_item_id, batch_id)
);

create index sale_item_batches_batch_id_idx on public.sale_item_batches (batch_id);

-- Money received from customers ("abonos") and, in slice 3, money returned to
-- them (kind 'refund'). Payments belong to the customer's balance, not to one
-- sale; sale_id is set only on the payment recorded by a sale paid at once,
-- which is how a sale without a customer still counts as cash received.
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customers (id),
  sale_id uuid references public.sales (id),
  kind text not null default 'payment' check (kind in ('payment', 'refund')),
  paid_at timestamptz not null default now(),
  amount integer not null check (amount > 0),
  method text not null check (method in ('efectivo', 'transferencia')),
  note text check (btrim(note) <> '' and char_length(note) <= 500),
  -- Slice 3: a payment entered by mistake is voided, never deleted.
  voided_at timestamptz,
  created_at timestamptz not null default now(),
  check (customer_id is not null or sale_id is not null)
);

create index payments_customer_id_idx on public.payments (customer_id);
create index payments_sale_id_idx on public.payments (sale_id);
create index payments_paid_at_idx on public.payments (paid_at desc);

alter table public.sales enable row level security;
alter table public.sale_items enable row level security;
alter table public.sale_item_batches enable row level security;
alter table public.payments enable row level security;

-- Read-only for the app: create_sale writes them. No delete grant or policy.
revoke all on public.sales, public.sale_items, public.sale_item_batches, public.payments
  from anon, authenticated;
grant select on public.sales, public.sale_items, public.sale_item_batches, public.payments
  to authenticated;

create policy sales_select on public.sales
  for select to authenticated using (true);
create policy sale_items_select on public.sale_items
  for select to authenticated using (true);
create policy sale_item_batches_select on public.sale_item_batches
  for select to authenticated using (true);
create policy payments_select on public.payments
  for select to authenticated using (true);

-- Records a sale with its items, deducts the stock items from their batches
-- (nearest expiry first, batches without expiry last) and, when it was paid at
-- once, records the payment. All of it or nothing. Returns the sale's id.
--
-- p_items is a JSON array of objects:
--   { "product_id": uuid, "kind": "stock" | "on_order", "quantity": integer > 0,
--     "unit_price": integer >= 0, "unit_cost": integer >= 0 | null }
-- unit_cost is read for on-order items only. Totals are computed here; the
-- client never sends them.
--
-- Errors (message, SQLSTATE):
--   not_authenticated (42501), no_items / invalid_item / invalid_discount /
--   invalid_amount / invalid_note / payment_method_required (22023),
--   customer_required,
--   customer_inactive, product_inactive (detail: product name),
--   not_enough_stock (detail: product name, hint: units available) (P0001),
--   customer_not_found / product_not_found (P0002).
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
  p_paid_at_once boolean,
  p_payment_method text,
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
  item jsonb;
  item_index integer;
  item_kind text;
  item_quantity integer;
  item_price integer;
  item_cost integer;
  item_id uuid;
  product record;
  batch record;
  needed integer;
  taken integer;
  available integer;
  has_on_order boolean := false;
  sale_subtotal bigint := 0;
  discount bigint;
  sale_total bigint;
  new_sale_id uuid;
  clean_note text := nullif(btrim(p_note), '');
  customer_active boolean;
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
      or (item ->> 'product_id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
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
    then
      raise exception 'invalid_item' using errcode = '22023', detail = format('item %s', item_index);
    end if;

    has_on_order := has_on_order or item ->> 'kind' = 'on_order';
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

  if p_paid_at_once is null then
    raise exception 'invalid_amount' using errcode = '22023', detail = 'paid_at_once is required';
  end if;
  if p_paid_at_once and sale_total > 0
    and coalesce(p_payment_method, '') not in ('efectivo', 'transferencia')
  then
    raise exception 'payment_method_required' using errcode = '22023';
  end if;

  -- A balance or an order needs someone to owe it or receive it.
  if p_customer_id is null then
    if not p_paid_at_once or has_on_order then
      raise exception 'customer_required' using errcode = 'P0001';
    end if;
  else
    -- Key share: the customer cannot be deleted while this sale is written.
    select is_active into customer_active
    from public.customers where id = p_customer_id for key share;
    if not found then
      raise exception 'customer_not_found' using errcode = 'P0002';
    end if;
    if not customer_active then
      raise exception 'customer_inactive' using errcode = 'P0001';
    end if;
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

  insert into public.sales (
    customer_id, subtotal, discount_type, discount_value, discount_amount, total,
    paid_at_once, note
  )
  values (
    p_customer_id, sale_subtotal, p_discount_type, coalesce(p_discount_value, 0), discount,
    sale_total, p_paid_at_once, clean_note
  )
  returning id into new_sale_id;

  for item, item_index in
    select value, ordinality::integer from jsonb_array_elements(p_items) with ordinality
  loop
    item_kind := item ->> 'kind';
    item_quantity := (item ->> 'quantity')::integer;
    item_price := (item ->> 'unit_price')::integer;
    item_cost := case when item_kind = 'on_order' then (item ->> 'unit_cost')::integer end;

    if item_kind = 'stock' then
      -- Batches are already locked; earlier items of this sale are already
      -- deducted from them.
      select coalesce(sum(quantity), 0) into available
      from public.product_batches
      where product_id = (item ->> 'product_id')::uuid;

      if available < item_quantity then
        raise exception 'not_enough_stock'
          using
            errcode = 'P0001',
            detail = (select name from public.products where id = (item ->> 'product_id')::uuid),
            hint = available::text;
      end if;
    end if;

    insert into public.sale_items (
      sale_id, product_id, kind, quantity, unit_price, line_total, unit_cost, delivered, position
    )
    values (
      new_sale_id, (item ->> 'product_id')::uuid, item_kind, item_quantity, item_price,
      item_quantity * item_price, item_cost,
      case when item_kind = 'on_order' then false end,
      item_index - 1
    )
    returning id into item_id;

    if item_kind = 'stock' then
      needed := item_quantity;

      -- FEFO: nearest expiry first, batches without expiry last, then oldest.
      for batch in
        select b.id, b.quantity, b.unit_cost
        from public.product_batches b
        where b.product_id = (item ->> 'product_id')::uuid and b.quantity > 0
        order by b.expiry_date asc nulls last, b.created_at, b.id
      loop
        exit when needed = 0;
        taken := least(needed, batch.quantity);

        -- The sync trigger keeps products.stock_quantity equal to the sum.
        update public.product_batches set quantity = quantity - taken where id = batch.id;

        insert into public.sale_item_batches (sale_item_id, batch_id, quantity, unit_cost)
        values (item_id, batch.id, taken, batch.unit_cost);

        needed := needed - taken;
      end loop;
    end if;
  end loop;

  -- A sale without a customer is always paid at once, so its money is still
  -- recorded here, linked to the sale.
  if p_paid_at_once and sale_total > 0 then
    insert into public.payments (customer_id, sale_id, kind, amount, method)
    values (p_customer_id, new_sale_id, 'payment', sale_total, p_payment_method);
  end if;

  return new_sale_id;
end;
$$;

revoke execute on function public.create_sale(
  uuid, text, integer, boolean, text, text, jsonb
) from public, anon;
grant execute on function public.create_sale(
  uuid, text, integer, boolean, text, text, jsonb
) to authenticated;
