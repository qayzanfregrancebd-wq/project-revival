-- Shared millilitre inventory. Run ONCE in Supabase > SQL Editor, BEFORE deploying the matching app code.
-- If it says "perfume_inventory already exists", it has already been applied.
begin;

-- OPENING STOCK: put the measured ml of every perfume here before running.
-- A perfume left out starts at 0 ml (out of stock) until set in Admin > Inventory.
create temporary table opening_stock (slug text primary key, physical_ml integer not null check (physical_ml >= 0));
-- insert into opening_stock values ('khamrah-qahwa', 100), ('hawas-ice', 100);
do $$ begin
  if exists (select 1 from opening_stock o where not exists (select 1 from public.products p where p.slug = o.slug)) then
    raise exception 'opening_stock names a perfume link that does not exist';
  end if;
end $$;

create table public.perfume_inventory (
  product_id uuid primary key references public.products(id) on delete cascade,
  physical_ml integer not null default 0 check (physical_ml >= 0),
  reserve_ml integer not null default 7 check (reserve_ml >= 0),
  updated_at timestamptz not null default now()
);
create table public.inventory_transactions (
  id bigint generated always as identity primary key,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  type text not null check (type in ('initial','sale','restock','adjustment','reserve_change','cancel_restore')),
  delta_ml integer not null default 0,
  physical_after integer not null,
  reserve_after integer not null,
  order_id uuid,
  admin_id uuid,
  note text not null default '',
  created_at timestamptz not null default now()
);
create index inventory_tx_product_idx on public.inventory_transactions (product_id, id desc);
create index inventory_tx_order_idx on public.inventory_transactions (order_id);

-- Admins may read. Nobody writes directly: every change goes through the functions below.
revoke all on public.perfume_inventory, public.inventory_transactions from anon, authenticated;
grant select on public.perfume_inventory, public.inventory_transactions to authenticated;
grant all on public.perfume_inventory, public.inventory_transactions to service_role;
alter table public.perfume_inventory enable row level security;
alter table public.inventory_transactions enable row level security;
create policy "Admins read inventory" on public.perfume_inventory for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins read inventory history" on public.inventory_transactions for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create function public.log_inventory(_pid uuid, _type text, _delta integer, _order uuid, _note text)
returns void language sql security definer set search_path = public as $$
  insert into public.inventory_transactions (product_id, product_name, type, delta_ml, physical_after, reserve_after, order_id, admin_id, note)
  select p.id, p.name, _type, _delta, i.physical_ml, i.reserve_ml, _order, auth.uid(), coalesce(_note, '')
  from public.products p join public.perfume_inventory i on i.product_id = p.id where p.id = _pid
$$;

-- Migration: one balance per perfume. The old per-size counts are kept, untouched, and noted in history.
insert into public.perfume_inventory (product_id, physical_ml)
select p.id, coalesce(o.physical_ml, 0) from public.products p left join opening_stock o on o.slug = p.slug;
select public.log_inventory(p.id, 'initial', i.physical_ml, null,
  'Opening stock. Old per-size counts: ' || coalesce((select string_agg(s.size_ml || 'ml x ' || s.stock, ', ' order by s.size_ml)
    from public.product_sizes s where s.product_id = p.id), 'none'))
from public.products p join public.perfume_inventory i on i.product_id = p.id;
drop table opening_stock;
comment on column public.product_sizes.stock is 'DEPRECATED: stock is shared, see perfume_inventory';

create function public.create_inventory_row() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfume_inventory (product_id) values (new.id);
  perform public.log_inventory(new.id, 'initial', 0, null, 'New perfume');
  return null;
end $$;
create trigger products_create_inventory after insert on public.products for each row execute function public.create_inventory_row();

-- Orders: stock_state is what makes a second deduction impossible. 'legacy' orders predate this system.
alter table public.orders add column stock_state text not null default 'none'
  check (stock_state in ('none','deducted','restored','kept','legacy'));
update public.orders set stock_state = 'legacy' where status in ('confirmed','shipped','delivered');

-- Runs inside the status update, which locks the order row: two confirmations are handled one after the other.
create function public.apply_order_stock() returns trigger language plpgsql security definer set search_path = public as $$
declare r record;
begin
  if tg_op = 'UPDATE' then new.stock_state := old.stock_state; else new.stock_state := 'none'; end if;
  if new.stock_state = 'legacy' then return new; end if;

  if new.status in ('confirmed','shipped','delivered') then
    if new.stock_state in ('none','restored') then
      for r in
        select (x->>'product_id')::uuid as pid, max(x->>'name') as name,
               sum(coalesce((x->>'size_ml')::int, substring(x->>'size' from '^[0-9]+')::int) * (x->>'qty')::int)::int as ml,
               bool_or(coalesce((x->>'size_ml')::int, substring(x->>'size' from '^[0-9]+')::int) is null
                       or coalesce((x->>'qty')::int, 0) <= 0 or x->>'product_id' is null) as bad
        from jsonb_array_elements(new.items) x group by 1 order by 1
      loop
        if r.bad or r.ml is null or r.ml <= 0 then raise exception 'Order % has an item without a perfume, size or quantity', new.order_number; end if;
        -- One conditional update: the balance can never go into the reserve or below zero.
        update public.perfume_inventory set physical_ml = physical_ml - r.ml, updated_at = now()
         where product_id = r.pid and physical_ml - reserve_ml >= r.ml;
        if not found then
          raise exception 'Not enough stock of % for order %: % ml needed', r.name, new.order_number, r.ml;
        end if;
        perform public.log_inventory(r.pid, 'sale', -r.ml, new.id, 'Order ' || new.order_number);
      end loop;
    end if;
    new.stock_state := 'deducted';
  elsif new.stock_state = 'deducted' then
    if old.status = 'confirmed' then
      -- Not shipped yet: put back exactly what the history says this order took.
      for r in select product_id as pid, -sum(delta_ml)::int as ml from public.inventory_transactions
               where order_id = new.id and product_id is not null group by 1 having sum(delta_ml) < 0 order by 1
      loop
        update public.perfume_inventory set physical_ml = physical_ml + r.ml, updated_at = now() where product_id = r.pid;
        perform public.log_inventory(r.pid, 'cancel_restore', r.ml, new.id, 'Order ' || new.order_number || ' ' || new.status);
      end loop;
      new.stock_state := 'restored';
    else
      -- Already shipped: the decant was poured, so nothing returns to the bottle automatically.
      new.stock_state := 'kept';
    end if;
  end if;
  return new;
end $$;
create trigger orders_apply_stock before insert or update on public.orders for each row execute function public.apply_order_stock();

create function public.require_admin() returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then
    raise exception 'Only an admin can change inventory' using errcode = '42501';
  end if;
end $$;

create function public.inventory_restock(_product_id uuid, _bottle_ml integer, _bottles integer, _note text default '')
returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.require_admin();
  if _bottle_ml is null or _bottles is null or _bottle_ml not between 1 and 5000 or _bottles not between 1 and 500 then
    raise exception 'Enter a bottle size and a number of bottles';
  end if;
  update public.perfume_inventory set physical_ml = physical_ml + _bottle_ml * _bottles, updated_at = now() where product_id = _product_id;
  if not found then raise exception 'Perfume not found'; end if;
  perform public.log_inventory(_product_id, 'restock', _bottle_ml * _bottles, null,
    _bottles || ' x ' || _bottle_ml || 'ml' || coalesce('. ' || nullif(trim(_note), ''), ''));
end $$;

create function public.inventory_adjust(_product_id uuid, _physical_ml integer, _note text)
returns void language plpgsql security definer set search_path = public as $$
declare before integer;
begin
  perform public.require_admin();
  if _physical_ml is null or _physical_ml < 0 then raise exception 'Physical stock cannot be negative'; end if;
  if coalesce(trim(_note), '') = '' then raise exception 'Write a reason for the adjustment'; end if;
  select physical_ml into before from public.perfume_inventory where product_id = _product_id for update;
  if not found then raise exception 'Perfume not found'; end if;
  if before = _physical_ml then return; end if;
  update public.perfume_inventory set physical_ml = _physical_ml, updated_at = now() where product_id = _product_id;
  perform public.log_inventory(_product_id, 'adjustment', _physical_ml - before, null, trim(_note));
end $$;

create function public.inventory_set_reserve(_product_id uuid, _reserve_ml integer)
returns void language plpgsql security definer set search_path = public as $$
declare before integer;
begin
  perform public.require_admin();
  if _reserve_ml is null or _reserve_ml < 0 then raise exception 'Reserve cannot be negative'; end if;
  select reserve_ml into before from public.perfume_inventory where product_id = _product_id for update;
  if not found then raise exception 'Perfume not found'; end if;
  if before = _reserve_ml then return; end if;
  update public.perfume_inventory set reserve_ml = _reserve_ml, updated_at = now() where product_id = _product_id;
  perform public.log_inventory(_product_id, 'reserve_change', 0, null, 'Reserve ' || before || 'ml to ' || _reserve_ml || 'ml');
end $$;

-- The shop sees only what can be sold, never the admin tables.
create function public.sellable_stock() returns table (product_id uuid, sellable_ml integer)
language sql stable security definer set search_path = public as $$
  select i.product_id, greatest(i.physical_ml - i.reserve_ml, 0) from public.perfume_inventory i
  join public.products p on p.id = i.product_id where p.is_active
$$;

-- Dashboard figures. Sales and decanted totals count orders made since this system started.
create function public.admin_inventory() returns table (
  product_id uuid, name text, physical_ml integer, reserve_ml integer, sizes integer[],
  sold_ml bigint, decanted_ml bigint, waiting_ml bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.require_admin();
  return query
  select p.id, p.name, i.physical_ml, i.reserve_ml,
    array(select s.size_ml from public.product_sizes s where s.product_id = p.id order by 1),
    coalesce((select -sum(t.delta_ml) from public.inventory_transactions t join public.orders o on o.id = t.order_id
      where t.product_id = p.id and o.status <> 'cancelled'), 0)::bigint,
    coalesce((select -sum(t.delta_ml) from public.inventory_transactions t join public.orders o on o.id = t.order_id
      where t.product_id = p.id and (o.status in ('shipped','delivered') or o.stock_state = 'kept')), 0)::bigint,
    coalesce((select sum(coalesce((x->>'size_ml')::int, substring(x->>'size' from '^[0-9]+')::int) * (x->>'qty')::int)
      from public.orders o, jsonb_array_elements(o.items) x
      where o.status = 'pending' and o.stock_state in ('none','restored') and x->>'product_id' = p.id::text), 0)::bigint
  from public.products p join public.perfume_inventory i on i.product_id = p.id
  order by p.name, p.id;
end $$;

-- Overview cards now count perfumes by millilitres instead of per-size counts.
create or replace function public.admin_overview() returns jsonb language sql stable set search_path = public as $$
  with s as (
    select greatest(i.physical_ml - i.reserve_ml, 0) as ml, min(z.size_ml) as smallest, max(z.size_ml) as largest
    from public.perfume_inventory i join public.product_sizes z on z.product_id = i.product_id
    group by i.product_id, i.physical_ml, i.reserve_ml)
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

revoke execute on function public.log_inventory(uuid, text, integer, uuid, text), public.create_inventory_row(),
  public.apply_order_stock(), public.require_admin(), public.inventory_restock(uuid, integer, integer, text),
  public.inventory_adjust(uuid, integer, text), public.inventory_set_reserve(uuid, integer),
  public.sellable_stock(), public.admin_inventory() from public, anon, authenticated;
grant execute on function public.inventory_restock(uuid, integer, integer, text), public.inventory_adjust(uuid, integer, text),
  public.inventory_set_reserve(uuid, integer), public.admin_inventory() to authenticated;
grant execute on function public.sellable_stock() to anon, authenticated, service_role;
notify pgrst, 'reload schema';
commit;
