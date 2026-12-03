-- RasyaStore admin, catalog, testimonials, orders, announcements, and media policies.
-- Apply only after reviewing the target Supabase project. Never add a service-role key to the frontend.

create table if not exists public.admin_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin','super_admin')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create or replace function public.is_rasyastore_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_roles
    where user_id = auth.uid() and is_active and role in ('admin','super_admin')
  );
$$;

revoke all on function public.is_rasyastore_admin() from public, anon;
grant execute on function public.is_rasyastore_admin() to authenticated;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  game text not null check (game in ('free_fire','mobile_legends')),
  product_name text not null check (length(trim(product_name)) between 1 and 160),
  public_account_id text check (public_account_id is null or public_account_id ~ '^[A-Za-z0-9_-]{1,80}$'),
  price numeric(12,2) not null check (price >= 0),
  description text not null default '' check (length(description) <= 5000),
  attributes jsonb not null default '{}'::jsonb check (jsonb_typeof(attributes) = 'object' and attributes - array['level','skins_count','bundles_count','items_count','heroes_count','rank','achievements'] = '{}'::jsonb),
  login_methods text[] not null default '{}' check (login_methods <@ array['Google','Facebook','VK','Apple ID','Moonton','TikTok','Guest']),
  image_paths text[] not null default '{}' check (cardinality(image_paths) <= 8),
  status text not null default 'available' check (status in ('available','reserved','sold')),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_public_listing_idx on public.products (game, is_active, sort_order, created_at desc);

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('direct','rekber')),
  display_name text not null check (length(trim(display_name)) between 1 and 100),
  message text not null default '' check (length(message) <= 3000),
  transaction_date date,
  transaction_status text not null default 'waiting' check (transaction_status in ('waiting','in_progress','success','cancelled')),
  verification_status text not null default 'pending' check (verification_status in ('pending','verified','rejected')),
  image_paths text[] not null default '{}' check (cardinality(image_paths) <= 8),
  display_order integer not null default 0,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (verification_status <> 'verified' or verified_at is not null)
);
create index if not exists testimonials_public_listing_idx on public.testimonials (category, verification_status, display_order, created_at desc);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  customer_name text not null check (length(trim(customer_name)) between 1 and 160),
  customer_contact text not null check (length(customer_contact) <= 200),
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  total numeric(12,2) not null check (total >= 0),
  status text not null default 'waiting' check (status in ('waiting','processing','success','cancelled')),
  admin_note text not null default '' check (length(admin_note) <= 3000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_contact_created_idx on public.orders (customer_contact, created_at desc);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 180),
  body text not null default '' check (length(body) <= 10000),
  is_published boolean not null default false,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (starts_at is null or ends_at is null or ends_at >= starts_at)
);

create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 180),
  image_path text not null,
  link_url text,
  is_active boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.create_public_order(p_product_id uuid, p_customer_name text, p_customer_contact text)
returns table(id uuid, order_code text, total numeric)
language plpgsql
security definer
set search_path = public
as $$
declare
  selected_product public.products%rowtype;
  created_id uuid;
  created_code text;
  recent_orders integer;
  clean_contact text := trim(coalesce(p_customer_contact, ''));
  clean_name text := trim(coalesce(p_customer_name, ''));
begin
  if length(clean_name) not between 1 and 160 or length(clean_contact) > 40
     or length(regexp_replace(clean_contact, '[^0-9]', '', 'g')) not between 7 and 20 then
    raise exception 'Nama atau kontak tidak valid' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext(regexp_replace(clean_contact, '[^0-9]', '', 'g'))::bigint);
  select count(*) into recent_orders from public.orders
    where regexp_replace(customer_contact, '[^0-9]', '', 'g') = regexp_replace(clean_contact, '[^0-9]', '', 'g')
      and created_at > now() - interval '10 minutes';
  if recent_orders >= 3 then
    raise exception 'Batas pesanan sementara tercapai' using errcode = 'P0001';
  end if;
  select * into selected_product from public.products
    where products.id = p_product_id for update;
  if not found or not selected_product.is_active or selected_product.status <> 'available' then
    raise exception 'Produk tidak tersedia' using errcode = 'P0001';
  end if;
  created_code := 'RS' || to_char(now(), 'YYMMDDHH24MISS') || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
  insert into public.orders (order_code, customer_name, customer_contact, items, total, status)
  values (
    created_code,
    clean_name,
    clean_contact,
    jsonb_build_array(jsonb_build_object('product_id', selected_product.id, 'product_name', selected_product.product_name, 'price', selected_product.price)),
    selected_product.price,
    'waiting'
  ) returning orders.id into created_id;
  update public.products set status = 'reserved' where products.id = selected_product.id;
  return query select created_id, created_code, selected_product.price;
end;
$$;
revoke all on function public.create_public_order(uuid,text,text) from public, anon, authenticated;
grant execute on function public.create_public_order(uuid,text,text) to service_role;

create or replace function public.admin_update_order_status(p_order_id uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  selected_order public.orders%rowtype;
  item jsonb;
  next_product_status text;
begin
  if not public.is_rasyastore_admin() then
    raise exception 'Akses admin diperlukan' using errcode = '42501';
  end if;
  if p_status not in ('waiting','processing','success','cancelled') then
    raise exception 'Status pesanan tidak valid' using errcode = '22023';
  end if;
  select * into selected_order from public.orders where orders.id = p_order_id for update;
  if not found then raise exception 'Pesanan tidak ditemukan' using errcode = 'P0002'; end if;
  update public.orders set status = p_status where orders.id = p_order_id;
  next_product_status := case when p_status = 'success' then 'sold' when p_status = 'cancelled' then 'available' else 'reserved' end;
  for item in select value from jsonb_array_elements(selected_order.items) loop
    if item ? 'product_id' then
      update public.products set status = next_product_status
      where products.id = (item->>'product_id')::uuid;
    end if;
  end loop;
end;
$$;
revoke all on function public.admin_update_order_status(uuid,text) from public, anon;
grant execute on function public.admin_update_order_status(uuid,text) to authenticated;

create or replace function public.set_rasyastore_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare table_name text;
begin
  foreach table_name in array array['products','testimonials','orders','announcements','banners'] loop
    execute format('drop trigger if exists set_updated_at on public.%I', table_name);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_rasyastore_updated_at()', table_name);
  end loop;
end;
$$;

alter table public.admin_roles enable row level security;
alter table public.products enable row level security;
alter table public.testimonials enable row level security;
alter table public.orders enable row level security;
alter table public.announcements enable row level security;
alter table public.banners enable row level security;

drop policy if exists admin_roles_read_self on public.admin_roles;
create policy admin_roles_read_self on public.admin_roles for select to authenticated using (user_id = auth.uid());

drop policy if exists products_public_read_active on public.products;
create policy products_public_read_active on public.products for select to anon, authenticated using (is_active);
drop policy if exists products_admin_manage on public.products;
create policy products_admin_manage on public.products for all to authenticated using (public.is_rasyastore_admin()) with check (public.is_rasyastore_admin());

drop policy if exists testimonials_public_read_verified on public.testimonials;
create policy testimonials_public_read_verified on public.testimonials for select to anon, authenticated using (verification_status = 'verified' and transaction_status = 'success');
drop policy if exists testimonials_admin_manage on public.testimonials;
create policy testimonials_admin_manage on public.testimonials for all to authenticated using (public.is_rasyastore_admin()) with check (public.is_rasyastore_admin());

drop policy if exists orders_admin_manage on public.orders;
create policy orders_admin_manage on public.orders for all to authenticated using (public.is_rasyastore_admin()) with check (public.is_rasyastore_admin());

drop policy if exists announcements_public_read_published on public.announcements;
create policy announcements_public_read_published on public.announcements for select to anon, authenticated using (is_published and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at >= now()));
drop policy if exists announcements_admin_manage on public.announcements;
create policy announcements_admin_manage on public.announcements for all to authenticated using (public.is_rasyastore_admin()) with check (public.is_rasyastore_admin());

drop policy if exists banners_public_read_active on public.banners;
create policy banners_public_read_active on public.banners for select to anon, authenticated using (is_active);
drop policy if exists banners_admin_manage on public.banners;
create policy banners_admin_manage on public.banners for all to authenticated using (public.is_rasyastore_admin()) with check (public.is_rasyastore_admin());

grant select on public.products, public.testimonials, public.announcements, public.banners to anon, authenticated;
grant insert, update, delete on public.products, public.testimonials, public.announcements, public.banners to authenticated;
grant select on public.admin_roles to authenticated;
grant select, insert, update, delete on public.orders to authenticated;

do $$
begin
  if exists (select 1 from storage.buckets where id in ('product-media','testimonial-media','banner-media') and public) then
    raise exception 'A RasyaStore media bucket already exists as public. Review the bucket before applying this migration.';
  end if;
end;
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
 ('product-media','product-media',false,12582912,array['image/jpeg','image/png','image/webp']),
 ('testimonial-media','testimonial-media',false,12582912,array['image/jpeg','image/png','image/webp']),
 ('banner-media','banner-media',false,12582912,array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists rasystore_public_media_read on storage.objects;
create policy rasystore_public_media_read on storage.objects for select to anon, authenticated using (
  (bucket_id = 'testimonial-media' and exists (
    select 1 from public.testimonials t
    where t.verification_status = 'verified' and t.transaction_status = 'success'
      and t.image_paths @> array[storage.objects.name]
  ))
  or (bucket_id = 'product-media' and exists (
    select 1 from public.products p where p.is_active and p.image_paths @> array[storage.objects.name]
  ))
  or (bucket_id = 'banner-media' and exists (
    select 1 from public.banners b where b.is_active and b.image_path = storage.objects.name
  ))
);
drop policy if exists rasystore_admin_media_select on storage.objects;
create policy rasystore_admin_media_select on storage.objects for select to authenticated using (
  bucket_id in ('product-media','testimonial-media','banner-media') and public.is_rasyastore_admin()
);
drop policy if exists rasystore_admin_media_insert on storage.objects;
create policy rasystore_admin_media_insert on storage.objects for insert to authenticated with check (bucket_id in ('product-media','testimonial-media','banner-media') and public.is_rasyastore_admin());
drop policy if exists rasystore_admin_media_update on storage.objects;
create policy rasystore_admin_media_update on storage.objects for update to authenticated using (bucket_id in ('product-media','testimonial-media','banner-media') and public.is_rasyastore_admin()) with check (bucket_id in ('product-media','testimonial-media','banner-media') and public.is_rasyastore_admin());
drop policy if exists rasystore_admin_media_delete on storage.objects;
create policy rasystore_admin_media_delete on storage.objects for delete to authenticated using (bucket_id in ('product-media','testimonial-media','banner-media') and public.is_rasyastore_admin());

-- No admin account is created here. Add only a trusted Auth user's UUID after review:
-- insert into public.admin_roles (user_id, role) values ('AUTH_USER_UUID', 'super_admin');
-- Orders are intentionally admin-only. Public order creation must go through a trusted Edge Function.
