-- Promotional popup: one settings row. Safe to run again; existing data is kept.
create table if not exists public.promo_popup (
  id integer primary key default 1 check (id = 1),
  enabled boolean not null default false,
  image_path text,
  frequency text not null default 'session' check (frequency in ('every_visit','session','daily','once')),
  delay_seconds integer not null default 3 check (delay_seconds between 0 and 120),
  starts_at timestamptz,
  ends_at timestamptz,
  pages text not null default 'all' check (pages in ('home','all')),
  show_desktop boolean not null default true,
  show_tablet boolean not null default true,
  show_mobile boolean not null default true,
  include_checkout boolean not null default false,
  device text not null default 'all'
);
alter table public.promo_popup add column if not exists corner_radius integer not null default 20 check (corner_radius between 0 and 48);
insert into public.promo_popup (id) values (1) on conflict (id) do nothing;

grant select on public.promo_popup to anon;
grant select, insert, update, delete on public.promo_popup to authenticated;
grant all on public.promo_popup to service_role;
alter table public.promo_popup enable row level security;

drop policy if exists "Public reads the live popup" on public.promo_popup;
create policy "Public reads the live popup" on public.promo_popup for select to anon, authenticated
  using (enabled and image_path is not null and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()));
drop policy if exists "Admins manage the popup" on public.promo_popup;
create policy "Admins manage the popup" on public.promo_popup for all to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

-- Makes the API see the new table straight away.
notify pgrst, 'reload schema';
