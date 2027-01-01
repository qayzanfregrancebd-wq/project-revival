-- Customer management. Run ONCE in Supabase > SQL Editor.
-- If it says "customers already exists", it has already been applied.
begin;

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  phone_key text not null unique,
  name text not null,
  phone text not null,
  email text,
  address text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.orders add column if not exists email text;
alter table public.orders add column customer_id uuid references public.customers(id) on delete set null;
create index orders_customer_idx on public.orders (customer_id);

revoke all on public.customers from anon, authenticated;
grant select, update, delete on public.customers to authenticated;
grant all on public.customers to service_role;
alter table public.customers enable row level security;
create policy "Admins read customers" on public.customers for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update customers" on public.customers for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete customers" on public.customers for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- 01712-345678, +880 1712 345678 and Bangla digits are all the same person.
create function public.phone_key(_phone text) returns text language sql immutable as $$
  select regexp_replace(regexp_replace(translate(_phone, '০১২৩৪৫৬৭৮৯', '0123456789'), '[^0-9]', '', 'g'), '^(00)?880', '0')
$$;

create function public.customer_before_save() returns trigger language plpgsql set search_path = public as $$
begin
  new.phone_key := public.phone_key(new.phone);
  new.email := nullif(lower(trim(new.email)), '');
  new.updated_at := now();
  if new.phone_key = '' then raise exception 'A phone number is required'; end if;
  return new;
end $$;
create trigger customers_before_save before insert or update on public.customers
  for each row execute function public.customer_before_save();

-- Every new order creates or updates its customer. A problem here never blocks the order.
create function public.link_order_customer() returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin
    insert into public.customers (phone_key, name, phone, email, address)
    values (public.phone_key(new.phone), new.customer_name, new.phone, new.email, new.address)
    on conflict (phone_key) do update
      set name = excluded.name, phone = excluded.phone, address = excluded.address,
          email = coalesce(excluded.email, customers.email)
    returning id into new.customer_id;
  exception when others then
    raise warning 'customer not linked to order %: %', new.order_number, sqlerrm;
  end;
  return new;
end $$;
create trigger orders_link_customer before insert on public.orders
  for each row execute function public.link_order_customer();

-- Customers from the orders you already have. Order details themselves are not changed.
insert into public.customers (phone_key, name, phone, email, address, created_at)
select distinct on (public.phone_key(phone)) public.phone_key(phone), customer_name, phone, email, address,
       min(created_at) over (partition by public.phone_key(phone))
from public.orders where public.phone_key(phone) <> ''
order by public.phone_key(phone), created_at desc;
update public.orders o set customer_id = c.id from public.customers c where c.phone_key = public.phone_key(o.phone);

-- The dashboard: totals are counted from the orders each time, so they cannot drift. Cancelled orders do not count.
create function public.admin_customers(_search text default '', _filter text default 'all', _sort text default 'newest', _limit integer default 20, _offset integer default 0)
returns jsonb language plpgsql stable set search_path = public as $$
declare result jsonb; q text := lower(trim(_search)); digits text := public.phone_key(_search);
begin
  if not public.has_role(auth.uid(), 'admin') then raise exception 'Admins only'; end if;
  with stats as (
    select c.id, c.name, c.phone, c.phone_key, c.email, c.address, c.created_at,
      count(o.id) filter (where o.status <> 'cancelled')::int as orders,
      coalesce(sum(o.total) filter (where o.status <> 'cancelled'), 0)::bigint as spent,
      coalesce(min(o.created_at), c.created_at) as first_order, max(o.created_at) as last_order,
      exists (select 1 from public.newsletter_subscribers n where n.email = c.email) as subscribed
    from public.customers c left join public.orders o on o.customer_id = c.id group by c.id
  ), found as (
    select * from stats
    where (q = '' or strpos(lower(name), q) > 0 or strpos(coalesce(email, ''), q) > 0 or (digits <> '' and strpos(phone_key, digits) > 0))
      and (_filter = 'all' or (_filter = 'returning' and orders > 1) or (_filter = 'new' and orders <= 1))
  ), page as (
    select row_number() over (order by
        case when _sort = 'spending' then spent end desc,
        case when _sort = 'oldest' then first_order end asc,
        case when _sort = 'newest' then first_order end desc, id) as n, *
    from found order by n limit _limit offset _offset
  )
  select jsonb_build_object(
    'summary', (select jsonb_build_object('total', count(*), 'new', count(*) filter (where orders <= 1),
                 'returning', count(*) filter (where orders > 1), 'revenue', coalesce(sum(spent), 0)) from stats),
    'matching', (select count(*) from found),
    'rows', coalesce((select jsonb_agg(to_jsonb(page) - 'n' - 'phone_key' order by n) from page), '[]'::jsonb))
  into result;
  return result;
end $$;
revoke execute on function public.admin_customers(text, text, text, integer, integer), public.link_order_customer() from public, anon, authenticated;
grant execute on function public.admin_customers(text, text, text, integer, integer) to authenticated;

notify pgrst, 'reload schema';
commit;
