-- Decant size multiplier ("6 ml x 3"). Run once in Supabase > SQL Editor, BEFORE deploying the matching code.
-- Safe to run again. Existing sizes get multiplier 1, so nothing changes for them.
begin;
alter table public.product_sizes add column if not exists multiplier integer not null default 1
  check (multiplier between 1 and 100);

-- A perfume may now sell both "6 ml" and "6 ml x 3".
alter table public.product_sizes drop constraint if exists product_sizes_product_id_size_ml_key;
create unique index if not exists product_sizes_product_size_multiplier_key
  on public.product_sizes (product_id, size_ml, multiplier);

notify pgrst, 'reload schema';
commit;
