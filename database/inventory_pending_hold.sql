-- Pending orders hold their millilitres. Run once in Supabase > SQL Editor, after shared_inventory.sql.
-- Safe to run again. No data is changed or removed.
begin;

-- Computed from the orders themselves, so confirming or cancelling releases a hold with no second record.
create or replace function public.held_ml(_pid uuid) returns integer language sql stable security definer set search_path = public as $$
  select coalesce(sum(coalesce((x->>'size_ml')::int, substring(x->>'size' from '^[0-9]+')::int) * (x->>'qty')::int), 0)::int
  from public.orders o, jsonb_array_elements(o.items) x
  where o.status = 'pending' and o.stock_state in ('none','restored') and x->>'product_id' = _pid::text
$$;

-- A new order is refused unless every perfume in it still has room. The row lock makes
-- two customers buying the last of a bottle go one after the other.
create or replace function public.check_new_order_stock() returns trigger language plpgsql security definer set search_path = public as $$
declare r record; free integer;
begin
  if new.status <> 'pending' then return new; end if;
  for r in
    select (x->>'product_id')::uuid as pid, max(x->>'name') as name,
           sum(coalesce((x->>'size_ml')::int, substring(x->>'size' from '^[0-9]+')::int) * (x->>'qty')::int)::int as ml,
           bool_or(coalesce((x->>'size_ml')::int, substring(x->>'size' from '^[0-9]+')::int, 0) <= 0
                   or coalesce((x->>'qty')::int, 0) <= 0 or x->>'product_id' is null) as bad
    from jsonb_array_elements(new.items) x group by 1 order by 1
  loop
    if r.bad then raise exception 'Order item without a perfume, size or quantity'; end if;
    select i.physical_ml - i.reserve_ml into free from public.perfume_inventory i where i.product_id = r.pid for update;
    -- Read the holds only after the lock, so an order committed while we waited is counted.
    if free is null or free - public.held_ml(r.pid) < r.ml then
      raise exception 'Not enough stock of % left for this order', r.name;
    end if;
  end loop;
  return new;
end $$;
drop trigger if exists orders_check_stock on public.orders;
create trigger orders_check_stock before insert on public.orders for each row execute function public.check_new_order_stock();

create or replace function public.sellable_stock() returns table (product_id uuid, sellable_ml integer)
language sql stable security definer set search_path = public as $$
  select i.product_id, greatest(i.physical_ml - i.reserve_ml - public.held_ml(i.product_id), 0)
  from public.perfume_inventory i join public.products p on p.id = i.product_id where p.is_active
$$;

create or replace function public.admin_overview() returns jsonb language sql stable set search_path = public as $$
  with s as (
    select a.sellable as ml, a.smallest, a.largest from (
      select greatest(i.physical_ml - i.reserve_ml - coalesce(h.ml, 0), 0) as sellable,
             min(z.size_ml) as smallest, max(z.size_ml) as largest
      from public.perfume_inventory i
      join public.product_sizes z on z.product_id = i.product_id
      left join (select x->>'product_id' as pid,
                   sum(coalesce((x->>'size_ml')::int, substring(x->>'size' from '^[0-9]+')::int) * (x->>'qty')::int) as ml
                 from public.orders o, jsonb_array_elements(o.items) x
                 where o.status = 'pending' and o.stock_state in ('none','restored') group by 1) h on h.pid = i.product_id::text
      group by i.product_id, i.physical_ml, i.reserve_ml, h.ml) a)
  select jsonb_build_object(
    'perfumes', (select count(*) from public.products),
    'hidden_perfumes', (select count(*) from public.products where not is_active),
    'low_stock', (select count(*) from s where ml >= smallest and ml < largest),
    'out_of_stock', (select count(*) from s where ml < smallest),
    'orders', (select count(*) from public.orders),
    'pending_orders', (select count(*) from public.orders where status = 'pending'),
    'sales', (select coalesce(sum(total), 0) from public.orders where status <> 'cancelled'),
    'live_offers', (select count(*) from public.offers where is_active and starts_at <= now() and (ends_at is null or ends_at > now())),
    'subscribers', (select count(*) from public.newsletter_subscribers),
    'pictures', (select count(*) from public.media))
$$;

revoke execute on function public.held_ml(uuid), public.check_new_order_stock() from public, anon, authenticated;
notify pgrst, 'reload schema';
commit;
