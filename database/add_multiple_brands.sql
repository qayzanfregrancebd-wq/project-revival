-- Several brands per perfume. Run once in Supabase > SQL Editor, BEFORE deploying the matching code.
-- Safe to run again. The old "brand" column stays and always holds the first brand.
begin;
alter table public.products add column if not exists brands text[] not null default '{}';

-- Keeps the two columns in step, and drops blanks and repeats however the row is written.
create or replace function public.sync_product_brands() returns trigger language plpgsql set search_path = public as $$
begin
  -- Only the old column was changed (old app code or a manual edit): it wins.
  if tg_op = 'UPDATE' and new.brand is distinct from old.brand and new.brands is not distinct from old.brands then
    new.brands := array[new.brand];
  end if;
  select coalesce(array_agg(name order by pos), '{}') into new.brands from (
    select distinct on (lower(btrim(b))) btrim(b) as name, pos
    from unnest(new.brands) with ordinality as u(b, pos)
    where btrim(b) <> '' order by lower(btrim(b)), pos) x;
  if cardinality(new.brands) = 0 then new.brands := array[coalesce(nullif(btrim(new.brand), ''), 'Qayzan')]; end if;
  new.brand := new.brands[1];
  return new;
end $$;
drop trigger if exists products_sync_brands on public.products;
create trigger products_sync_brands before insert or update on public.products
  for each row execute function public.sync_product_brands();

-- Existing perfumes get their single brand as the first entry.
update public.products set brands = array[brand] where cardinality(brands) = 0;
notify pgrst, 'reload schema';
commit;
