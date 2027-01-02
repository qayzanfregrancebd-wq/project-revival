-- Gender for each perfume. Safe to run again. Existing perfumes stay unassigned until you choose.
alter table public.products add column if not exists gender text;
alter table public.products drop constraint if exists products_gender_check;
alter table public.products add constraint products_gender_check check (gender in ('male','female','unisex'));
notify pgrst, 'reload schema';
