-- Destination link for the promotional popup. Run once in Supabase > SQL Editor.
-- Safe to run again; the existing popup settings are kept.
alter table public.promo_popup add column if not exists link_url text
  check (link_url is null or link_url ~ '^(https://|/[^/]|/$)');
notify pgrst, 'reload schema';
