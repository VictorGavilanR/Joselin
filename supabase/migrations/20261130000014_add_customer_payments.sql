-- Customer accounts, delivery 2 of the sales redesign: what each customer owes
-- and the payments ("abonos") recorded later, apart from a sale. Deploy
-- together with the app that shows "Cuenta" on the customer page and the
-- balances in the customer and sale lists.
--
-- Balance of a customer = totals of her non-voided sales
--   - her non-voided payments (kind 'payment') + her non-voided refunds.
-- Payments belong to the balance, not to one sale; how they cover each sale
-- (oldest first) is only computed in the app, for display.

-- One row per customer (active or not), 0 when she has no sales or payments.
-- security_invoker: read with the caller's rights, so the RLS policies of
-- customers, sales and payments apply as if the app read the tables itself.
create view public.customer_balances
with (security_invoker = true)
as
select
  c.id as customer_id,
  coalesce(s.sales_total, 0)::bigint as sales_total,
  -- Payments minus refunds.
  coalesce(p.paid_total, 0)::bigint as paid_total,
  (coalesce(s.sales_total, 0) - coalesce(p.paid_total, 0))::bigint as balance
from public.customers c
left join (
  select customer_id, sum(total) as sales_total
  from public.sales
  where voided_at is null and customer_id is not null
  group by customer_id
) s on s.customer_id = c.id
left join (
  select
    customer_id,
    sum(case when kind = 'payment' then amount else -amount end) as paid_total
  from public.payments
  where voided_at is null and customer_id is not null
  group by customer_id
) p on p.customer_id = c.id;

comment on view public.customer_balances is
  'What each customer owes: non-voided sale totals minus non-voided payments plus refunds.';

revoke all on public.customer_balances from anon, authenticated;
grant select on public.customer_balances to authenticated;

-- Records a payment ("abono") of a customer towards her balance, apart from
-- any sale. Returns the payment's id.
--
-- The customer only has to exist: a deactivated customer may still pay what
-- she owes. The amount is a whole CLP above 0 and never above the current
-- balance. p_paid_on is the day it was paid (the device's calendar day): from
-- 2020-01-01 up to today, with one day ahead tolerated because "today" on the
-- device may already be "tomorrow" for the server's time zone (UTC). A payment
-- made today keeps the current moment; an earlier one is stored at noon of
-- that day in Chile, so it shows on the right day.
--
-- Errors (message, SQLSTATE):
--   not_authenticated (42501),
--   invalid_amount / payment_method_required / invalid_paid_on /
--   invalid_note (22023),
--   customer_not_found (P0002),
--   amount_above_balance (P0001, hint: the current balance, 0 or more).
--
-- Security definer, like create_sale: the app has no write grants on
-- payments. It bypasses RLS: today every policy lets any authenticated user
-- see and change every row. If policies ever restrict rows per user, check
-- them here too.
create function public.record_payment(
  p_customer_id uuid,
  p_amount integer,
  p_method text,
  p_paid_on date,
  p_note text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_note text := nullif(btrim(p_note), '');
  chile_today date := (now() at time zone 'America/Santiago')::date;
  balance bigint;
  new_payment_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  if p_amount is null or p_amount <= 0 then
    raise exception 'invalid_amount' using errcode = '22023';
  end if;

  if coalesce(p_method, '') not in ('efectivo', 'transferencia') then
    raise exception 'payment_method_required' using errcode = '22023';
  end if;

  if p_paid_on is null or p_paid_on < date '2020-01-01' or p_paid_on > current_date + 1 then
    raise exception 'invalid_paid_on' using errcode = '22023';
  end if;

  if char_length(clean_note) > 500 then
    raise exception 'invalid_note' using errcode = '22023';
  end if;

  -- Two payments of the same customer wait for each other here, so both
  -- cannot fit under the same balance. create_sale takes a key share lock,
  -- which does not wait: a new sale only raises the balance.
  perform 1 from public.customers where id = p_customer_id for no key update;
  if not found then
    raise exception 'customer_not_found' using errcode = 'P0002';
  end if;

  select
    coalesce((
      select sum(total) from public.sales
      where customer_id = p_customer_id and voided_at is null
    ), 0)
    - coalesce((
      select sum(case when kind = 'payment' then amount else -amount end)
      from public.payments
      where customer_id = p_customer_id and voided_at is null
    ), 0)
  into balance;

  if p_amount > balance then
    raise exception 'amount_above_balance'
      using errcode = 'P0001', hint = greatest(balance, 0)::text;
  end if;

  insert into public.payments (customer_id, sale_id, kind, paid_at, amount, method, note)
  values (
    p_customer_id, null, 'payment',
    case
      when p_paid_on >= chile_today then now()
      else (p_paid_on + time '12:00') at time zone 'America/Santiago'
    end,
    p_amount, p_method, clean_note
  )
  returning id into new_payment_id;

  return new_payment_id;
end;
$$;

revoke execute on function public.record_payment(uuid, integer, text, date, text)
  from public, anon;
grant execute on function public.record_payment(uuid, integer, text, date, text)
  to authenticated;
