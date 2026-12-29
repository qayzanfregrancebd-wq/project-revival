create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  brand text not null default 'Qayzan',
  category text not null default 'designer',
  scent_family text not null default 'Woody',
  notes text not null default '',
  description text not null default '',
  price integer not null default 0 check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  image_key text not null default 'bottle-signature',
  image_url text,
  is_featured boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
grant select on public.products to anon;
grant select, insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "Public reads visible products" on public.products for select to anon using (is_active);
create policy "Signed-in reads products" on public.products for select to authenticated
  using (is_active or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins insert products" on public.products for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update products" on public.products for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete products" on public.products for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create table public.offers (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  offer_type text not null default 'discount' check (offer_type in ('discount','combo','decant','free_delivery')),
  discount_type text not null default 'percentage' check (discount_type in ('percentage','fixed')),
  discount_value integer not null default 0 check (discount_value >= 0),
  coupon_code text,
  min_order_amount integer not null default 0 check (min_order_amount >= 0),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  is_active boolean not null default true,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
grant select on public.offers to anon;
grant select, insert, update, delete on public.offers to authenticated;
grant all on public.offers to service_role;
alter table public.offers enable row level security;
create policy "Public reads live offers" on public.offers for select to anon
  using (is_active and starts_at <= now() and (ends_at is null or ends_at > now()));
create policy "Signed-in reads offers" on public.offers for select to authenticated
  using ((is_active and starts_at <= now() and (ends_at is null or ends_at > now()))
    or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins insert offers" on public.offers for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update offers" on public.offers for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete offers" on public.offers for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create table public.offer_products (
  offer_id uuid not null references public.offers(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  primary key (offer_id, product_id)
);
create index offer_products_product_id_idx on public.offer_products (product_id);
grant select on public.offer_products to anon;
grant select, insert, delete on public.offer_products to authenticated;
grant all on public.offer_products to service_role;
alter table public.offer_products enable row level security;
create policy "Public reads offer products" on public.offer_products for select to anon using (true);
create policy "Signed-in reads offer products" on public.offer_products for select to authenticated using (true);
create policy "Admins insert offer products" on public.offer_products for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete offer products" on public.offer_products for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create table public.store_settings (
  id integer primary key default 1 check (id = 1),
  delivery_inside_dhaka integer not null default 70 check (delivery_inside_dhaka >= 0),
  delivery_outside_dhaka integer not null default 130 check (delivery_outside_dhaka >= 0),
  whatsapp_number text not null default ''
);
grant select on public.store_settings to anon;
grant select, update on public.store_settings to authenticated;
grant all on public.store_settings to service_role;
alter table public.store_settings enable row level security;
create policy "Public reads settings" on public.store_settings for select to anon using (true);
create policy "Signed-in reads settings" on public.store_settings for select to authenticated using (true);
create policy "Admins update settings" on public.store_settings for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_name text not null,
  phone text not null,
  address text not null,
  area text not null check (area in ('inside','outside')),
  note text not null default '',
  items jsonb not null,
  subtotal integer not null,
  discount integer not null default 0,
  delivery_charge integer not null,
  total integer not null,
  coupon_code text,
  status text not null default 'pending' check (status in ('pending','confirmed','shipped','delivered','cancelled')),
  created_at timestamptz not null default now()
);
create index orders_created_at_idx on public.orders (created_at desc);
grant select, update on public.orders to authenticated;
grant all on public.orders to service_role;
alter table public.orders enable row level security;
create policy "Admins read orders" on public.orders for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update orders" on public.orders for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now()
);
grant select on public.newsletter_subscribers to authenticated;
grant all on public.newsletter_subscribers to service_role;
alter table public.newsletter_subscribers enable row level security;
create policy "Admins read subscribers" on public.newsletter_subscribers for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

create table public.product_sizes (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size_ml integer not null check (size_ml > 0),
  price integer not null default 0 check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  unique (product_id, size_ml)
);
grant select on public.product_sizes to anon;
grant select, insert, update, delete on public.product_sizes to authenticated;
grant all on public.product_sizes to service_role;
alter table public.product_sizes enable row level security;
create policy "Public reads sizes" on public.product_sizes for select to anon using (true);
create policy "Signed-in reads sizes" on public.product_sizes for select to authenticated using (true);
create policy "Admins insert sizes" on public.product_sizes for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update sizes" on public.product_sizes for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete sizes" on public.product_sizes for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

insert into public.store_settings (id) values (1);

insert into public.products (id, slug, name, brand, category, scent_family, notes, description, price, stock, image_key, is_featured) values
  ('10000000-0000-0000-0000-000000000001','khamrah-qahwa','Khamrah Qahwa','Lattafa','middle_eastern','Gourmand','Warm • Sweet • Gourmand','A rich, coffee-kissed gourmand with warm spices and a sweet, lingering trail.',4200,20,'photo-khamrah-qahwa',true),
  ('10000000-0000-0000-0000-000000000002','hawas-ice','Hawas Ice','Rasasi','middle_eastern','Fresh','Fresh • Aquatic • Aromatic','A crisp, icy aquatic with aromatic freshness made for long, warm days.',5500,20,'photo-hawas-ice',true),
  ('10000000-0000-0000-0000-000000000003','asad-bourbon','Asad Bourbon','Lattafa','middle_eastern','Oriental','Warm • Spicy • Sweet','Warm spice wrapped in sweet, boozy depth for evenings that last.',3800,20,'photo-asad-bourbon',true),
  ('10000000-0000-0000-0000-000000000004','bois-rouge','Bois Rouge','Qayzan','designer','Woody','Bold • Passionate • Timeless','Bold. Passionate. Timeless. A deep red woody signature.',2450,15,'bottle-bois-rouge',true),
  ('10000000-0000-0000-0000-000000000005','qayzan-signature','Qayzan Signature','Qayzan','designer','Woody','Woody • Amber • Smoky','Crafted with the finest ingredients, a scent that lingers, inspires, and defines you.',2850,15,'bottle-signature',true),
  ('10000000-0000-0000-0000-000000000009','afnan-supremacy-collectors-edition','Supremacy Collector''s Edition','Afnan','middle_eastern','Woody','Fruity • Woody • Musky','A bold, long-lasting signature in a speckled stone-grey bottle.',6500,10,'photo-afnan-supremacy',true),
  ('10000000-0000-0000-0000-000000000010','kenzo-homme-edp','Kenzo Homme EDP','Kenzo','designer','Woody','Woody • Aquatic • Spicy','A deep woody marine eau de parfum in a midnight-black bottle.',9500,10,'photo-kenzo-homme',true);

insert into public.product_sizes (product_id, size_ml, price, stock)
select p.id, s.ml, s.price, 30
from public.products p
cross join (values (3, 250), (6, 450), (10, 700), (15, 1050), (30, 1900)) as s(ml, price)
where p.slug in ('khamrah-qahwa','hawas-ice','asad-bourbon','afnan-supremacy-collectors-edition','kenzo-homme-edp');

insert into public.offers (id, title, description, offer_type, discount_type, discount_value, coupon_code, min_order_amount, ends_at, is_sample) values
  ('20000000-0000-0000-0000-000000000001','Sample offer: 15% off Hawas Ice','Sample offer for preview only. Delete or edit it from the admin panel.','discount','percentage',15,null,0, now() + interval '14 days', true),
  ('20000000-0000-0000-0000-000000000002','Sample offer: Lattafa duo combo','Sample offer for preview only. Buy Khamrah Qahwa and Asad Bourbon together and save ৳200.','combo','fixed',200,null,0, now() + interval '10 days', true),
  ('20000000-0000-0000-0000-000000000003','Sample offer: 10% off decants','Sample offer for preview only. 10% off every decant size. Delete or edit it from the admin panel.','decant','percentage',10,null,0, now() + interval '21 days', true),
  ('20000000-0000-0000-0000-000000000004','Sample offer: Free delivery over ৳3,000','Sample offer for preview only. Free delivery anywhere in Bangladesh on orders above ৳3,000.','free_delivery','fixed',0,null,3000, now() + interval '30 days', true),
  ('20000000-0000-0000-0000-000000000005','Sample offer: Coupon SAMPLE10','Sample offer for preview only. Enter the code at checkout for 10% off your bag.','discount','percentage',10,'SAMPLE10',0, now() + interval '30 days', true);

insert into public.offer_products (offer_id, product_id) values
  ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002'),
  ('20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001'),
  ('20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000003');
comment on column public.products.price is 'DEPRECATED: the store sells only decants; prices live in product_sizes.price';
comment on column public.products.stock is 'DEPRECATED: the store sells only decants; stock lives in product_sizes.stock';
