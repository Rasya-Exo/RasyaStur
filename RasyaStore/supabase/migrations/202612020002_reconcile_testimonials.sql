-- Reconcile an existing testimonials table that may have been created without
-- the moderation columns used by the public page and admin dashboard.

alter table public.testimonials
  add column if not exists category text,
  add column if not exists display_name text,
  add column if not exists message text not null default '',
  add column if not exists transaction_date date,
  add column if not exists transaction_status text not null default 'waiting',
  add column if not exists verification_status text not null default 'pending',
  add column if not exists image_paths text[] not null default '{}',
  add column if not exists display_order integer not null default 0,
  add column if not exists verified_at timestamptz,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

update public.testimonials
set verification_status = 'pending'
where verification_status is null;

update public.testimonials
set transaction_status = 'waiting'
where transaction_status is null;

create index if not exists testimonials_public_listing_idx
  on public.testimonials (category, verification_status, display_order, created_at desc);

alter table public.testimonials enable row level security;

drop policy if exists testimonials_public_read_verified on public.testimonials;
create policy testimonials_public_read_verified
  on public.testimonials
  for select
  to anon, authenticated
  using (
    verification_status = 'verified'
    and transaction_status = 'success'
  );

drop policy if exists testimonials_admin_manage on public.testimonials;
create policy testimonials_admin_manage
  on public.testimonials
  for all
  to authenticated
  using (public.is_rasyastore_admin())
  with check (public.is_rasyastore_admin());

grant select on public.testimonials to anon, authenticated;
grant insert, update, delete on public.testimonials to authenticated;

drop policy if exists rasystore_public_media_read on storage.objects;
create policy rasystore_public_media_read
  on storage.objects
  for select
  to anon, authenticated
  using (
    (
      bucket_id = 'testimonial-media'
      and exists (
        select 1
        from public.testimonials t
        where t.verification_status = 'verified'
          and t.transaction_status = 'success'
          and t.image_paths @> array[storage.objects.name]
      )
    )
    or (
      bucket_id = 'product-media'
      and exists (
        select 1
        from public.products p
        where p.is_active
          and p.image_paths @> array[storage.objects.name]
      )
    )
    or (
      bucket_id = 'banner-media'
      and exists (
        select 1
        from public.banners b
        where b.is_active
          and b.image_path = storage.objects.name
      )
    )
  );
