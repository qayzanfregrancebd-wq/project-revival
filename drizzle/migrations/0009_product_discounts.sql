-- Per-perfume discounts. Safe to run again; products and prices are not changed.
create table if not exists public.product_discounts (
  product_id uuid primary key references public.products(id) on delete cascade,
  enabled boolean not null default false,
  percent integer not null default 0 check (percent between 0 and 90),
  -- Hand-typed discounted prices, by decant size id. A size not listed uses the percentage.
  manual_prices jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
grant select on public.product_discounts to anon;
grant select, insert, update, delete on public.product_discounts to authenticated;
grant all on public.product_discounts to service_role;
alter table public.product_discounts enable row level security;
drop policy if exists "Public reads live discounts" on public.product_discounts;
create policy "Public reads live discounts" on public.product_discounts for select to anon, authenticated using (enabled);
drop policy if exists "Admins manage discounts" on public.product_discounts;
create policy "Admins manage discounts" on public.product_discounts for all to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
notify pgrst, 'reload schema';
