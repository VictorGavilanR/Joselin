-- Deleting a product, allowed only while nothing else depends on it.
-- The app calls delete_product; there is still no delete grant or policy on
-- products or product_batches, so a direct delete from the client fails.
--
-- How the protection works: the function deletes the product's own batches and
-- then the product. Any other row that references the product (or one of its
-- batches) through a foreign key makes that delete fail, and the function
-- turns the failure into the error 'product_in_use'. Nothing is deleted then.
--
-- Future tables that reference products or product_batches (sale items, stock
-- movements, orders...) MUST declare the foreign key as ON DELETE RESTRICT (or
-- the default NO ACTION, not deferrable). Never ON DELETE CASCADE or SET NULL:
-- those would silently delete or detach history instead of blocking the delete.

-- Security definer, so the client needs no delete grant on the tables. It
-- bypasses RLS: today every policy lets any authenticated user see and change
-- every product. If policies ever restrict rows per user, check them here too.
create function public.delete_product(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  -- The lock also makes a concurrent insert that references the product wait
  -- until this transaction ends, and then fail.
  perform 1 from public.products where id = p_id for update;
  if not found then
    raise exception 'product_not_found' using errcode = 'P0002';
  end if;

  -- A block with its own handler: on failure, both deletes are undone.
  begin
    delete from public.product_batches where product_id = p_id;
    delete from public.products where id = p_id;
  exception
    when foreign_key_violation then
      raise exception 'product_in_use'
        using
          errcode = '23503',
          detail = sqlerrm,
          hint = 'Other records depend on this product. Deactivate it instead.';
  end;
end;
$$;

revoke execute on function public.delete_product(uuid) from public, anon;
grant execute on function public.delete_product(uuid) to authenticated;
