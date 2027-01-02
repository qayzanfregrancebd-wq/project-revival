-- Perfume Section: its own posters and settings, separate from offers. Safe to run again.
create table if not exists public.perfume_posters (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  image_url text not null check (image_url ~ '^(https://|/api/media/)'),
  link_url text not null default '' check (link_url = '' or link_url ~ '^(https://|/$|/[^/])'),
  published boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists public.perfume_section (
  id integer primary key default 1 check (id = 1),
  enabled boolean not null default true,
  eyebrow text not null default '',
  heading text not null default 'Perfume Collection',
  subtitle text not null default '',
  description text not null default '',
  view_all_text text not null default 'View all perfumes',
  show_view_all boolean not null default true,
  show_arrows boolean not null default true,
  autoplay boolean not null default false,
  autoplay_seconds integer not null default 5 check (autoplay_seconds between 2 and 30),
  per_desktop integer not null default 3 check (per_desktop between 2 and 4)
);
insert into public.perfume_section (id) values (1) on conflict (id) do nothing;

do $$
declare t text;
begin
  foreach t in array array['perfume_posters','perfume_section'] loop
    execute format('grant select on public.%I to anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "Admins manage %s" on public.%I', t, t);
    execute format('create policy "Admins manage %s" on public.%I for all to authenticated using ((select public.has_role((select auth.uid()), ''admin''))) with check ((select public.has_role((select auth.uid()), ''admin'')))', t, t);
  end loop;
end $$;
drop policy if exists "Public reads published posters" on public.perfume_posters;
create policy "Public reads published posters" on public.perfume_posters for select to anon, authenticated using (published);
drop policy if exists "Public reads section settings" on public.perfume_section;
create policy "Public reads section settings" on public.perfume_section for select to anon, authenticated using (true);

create or replace function public.block_perfume_media_delete() returns trigger language plpgsql set search_path = public as $$
begin
  if exists (select 1 from public.perfume_posters p where p.image_url = old.url) then
    raise exception 'media_in_use' using errcode = 'P0001';
  end if;
  return old;
end $$;
drop trigger if exists media_block_perfume_delete on public.media;
create trigger media_block_perfume_delete before delete on public.media for each row execute function public.block_perfume_media_delete();
notify pgrst, 'reload schema';
