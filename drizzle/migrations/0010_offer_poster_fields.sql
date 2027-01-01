-- Poster fields on offers. Safe to run again; existing offers and their perfumes are kept.
do $$
declare first_run boolean := not exists (select 1 from information_schema.columns
  where table_schema = 'public' and table_name = 'offers' and column_name = 'poster_url');
begin
  alter table public.offers add column if not exists poster_url text
    check (poster_url is null or poster_url ~ '^(https://|/api/media/)');
  alter table public.offers add column if not exists poster_alt text not null default '';
  alter table public.offers add column if not exists poster_order integer not null default 0;
  alter table public.offers add column if not exists link_url text
    check (link_url is null or link_url ~ '^(https://|/[^/]|/$)');
  -- Posters added with the earlier poster manager become offers, once.
  if first_run and to_regclass('public.offer_posters') is not null then
    insert into public.offers (id, title, discount_value, is_active, poster_url, poster_alt, created_at)
    select id, title, 0, is_active, image_url, title, created_at from public.offer_posters
    on conflict (id) do nothing;
  end if;
end $$;

-- A library picture used by an offer cannot be deleted, and replacing it updates the offer.
create or replace function public.block_poster_media_delete() returns trigger language plpgsql set search_path = public as $$
begin
  if exists (select 1 from public.offers o where o.poster_url = old.url) then
    raise exception 'media_in_use' using errcode = 'P0001';
  end if;
  return old;
end $$;
create or replace function public.sync_poster_media() returns trigger language plpgsql set search_path = public as $$
begin
  update public.offers set poster_url = new.url where poster_url = old.url;
  return new;
end $$;
notify pgrst, 'reload schema';
