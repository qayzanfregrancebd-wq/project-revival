-- Decant size multiplier ("6 ml x 3"). Run once in Supabase > SQL Editor, BEFORE deploying the matching code.
-- Safe to run again. Existing sizes get multiplier 1, so nothing changes for them.
begin;
alter table public.product_sizes add column if not exists multiplier integer not null default 1
  check (multiplier between 1 and 100);

-- A perfume may now sell both "6 ml" and "6 ml x 3".
alter table public.product_sizes drop constraint if exists product_sizes_product_id_size_ml_key;
create unique index if not exists product_sizes_product_size_multiplier_key
  on public.product_sizes (product_id, size_ml, multiplier);

-- Overview cards: a size needs size_ml x multiplier millilitres of stock.
create or replace function public.admin_overview() returns jsonb language sql stable set search_path = public as $$
  with s as (
    select a.sellable as ml, a.smallest, a.largest from (
      select greatest(i.physical_ml - i.reserve_ml - coalesce(h.ml, 0), 0) as sellable,
             min(z.size_ml * z.multiplier) as smallest, max(z.size_ml * z.multiplier) as largest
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
notify pgrst, 'reload schema';
commit;
