-- Facebook and Instagram links in Store Settings. Safe to run again; existing settings are kept.
alter table public.store_settings add column if not exists facebook_url text not null default '';
alter table public.store_settings add column if not exists instagram_url text not null default '';

-- Only https links (or empty) can be stored.
alter table public.store_settings drop constraint if exists store_settings_social_urls;
alter table public.store_settings add constraint store_settings_social_urls check (
  (facebook_url = '' or (facebook_url like 'https://%' and char_length(facebook_url) <= 300)) and
  (instagram_url = '' or (instagram_url like 'https://%' and char_length(instagram_url) <= 300))
);

-- Makes the API see the new columns straight away.
notify pgrst, 'reload schema';
