-- FITORA Global Brand & Shopping Platform Directory Migration
-- Safe additive migration: preserves all user accounts, measurements, history, saved products, and catalog overrides.
-- Run after 001–004 migrations in Supabase SQL Editor.

create extension if not exists pgcrypto;

-- 1. Optional Footwear Foot-Length Support on Private Measurement Tables
alter table public.body_measurements
  add column if not exists foot_length numeric(5,2) check (foot_length is null or (foot_length >= 10 and foot_length <= 38));

alter table public.measurement_history
  add column if not exists foot_length numeric(5,2) check (foot_length is null or (foot_length >= 10 and foot_length <= 38));

-- 2. Extend shopping_products chart_group check constraint for Footwear & Innerwear & Lingerie
do $$
declare
  c_name text;
begin
  for c_name in
    select conname
    from pg_constraint
    where conrelid = 'public.shopping_products'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%chart_group%'
  loop
    execute format('alter table public.shopping_products drop constraint if exists %I', c_name);
  end loop;
end $$;

alter table public.shopping_products
  add constraint shopping_products_chart_group_valid
  check (
    chart_group in (
      'Tops & Shirts',
      'Bottoms & Denim',
      'Kurtas & Ethnic',
      'Dresses',
      'Jackets & Activewear',
      'Footwear',
      'Innerwear & Lingerie'
    )
  );

-- 3. Global Deduplicated Brand Directory Table
create table if not exists public.brand_directory (
  id text primary key,
  slug text not null unique,
  name text not null,
  logo_url text not null default '',
  official_website text not null check (official_website ~ '^https://'),
  country_of_origin text not null,
  market text not null check (market in ('India', 'International')),
  brand_category text not null check (
    brand_category in (
      'International Fashion',
      'Indian Fashion',
      'Footwear & Sportswear',
      'Luxury & Premium',
      'Innerwear & Activewear',
      'Kidswear'
    )
  ),
  brand_categories jsonb not null default '[]'::jsonb,
  entity_role text not null default 'Fashion Brand',
  parent_brand_id text references public.brand_directory(id) on delete set null,
  tier text not null,
  supported_categories jsonb not null default '[]'::jsonb,
  gender_age_groups jsonb not null default '["Men", "Women"]'::jsonb,
  sizing_systems jsonb not null default '["IN", "US", "UK", "EU"]'::jsonb,
  description text not null,
  fit_notes text not null default '',
  verification_status text not null default 'Verified' check (
    verification_status in ('Verified', 'Pending Verification', 'Unverified')
  ),
  last_verified_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_brand_directory_category on public.brand_directory(brand_category);
create index if not exists idx_brand_directory_country on public.brand_directory(country_of_origin);
create index if not exists idx_brand_directory_market on public.brand_directory(market);
create index if not exists idx_brand_directory_verification on public.brand_directory(verification_status);

drop trigger if exists trg_brand_directory_updated_at on public.brand_directory;
create trigger trg_brand_directory_updated_at
  before update on public.brand_directory
  for each row execute function public.handle_updated_at();

alter table public.brand_directory enable row level security;

drop policy if exists "Public read access to brand directory" on public.brand_directory;
create policy "Public read access to brand directory"
  on public.brand_directory for select
  using (true);

drop policy if exists "Admins manage brand directory" on public.brand_directory;
create policy "Admins manage brand directory"
  on public.brand_directory for all
  using (
    exists (
      select 1 from public.user_profiles
      where id = auth.uid() and role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.user_profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- 4. Extend Shopping Retailers / Platforms Directory
alter table public.shopping_retailers
  add column if not exists platform_type text not null default 'Multi-Brand Marketplace',
  add column if not exists supported_categories jsonb not null default '[]'::jsonb,
  add column if not exists api_available boolean not null default false,
  add column if not exists affiliate_integration_status text not null default 'Available – Not Configured',
  add column if not exists product_feed_status text not null default 'Not Configured',
  add column if not exists integration_display_status text not null default 'External Search Only' check (
    integration_display_status in ('Connected', 'Available – Not Configured', 'External Search Only', 'Unsupported', 'Error')
  ),
  add column if not exists availability_note text not null default '';

drop policy if exists "Admins manage shopping retailers" on public.shopping_retailers;
create policy "Admins manage shopping retailers"
  on public.shopping_retailers for all
  using (
    exists (
      select 1 from public.user_profiles
      where id = auth.uid() and role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.user_profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- 5. Normalized Brand Size Charts Table
create table if not exists public.brand_size_charts (
  id text primary key,
  brand_id text not null references public.brand_directory(id) on delete cascade,
  category_group text not null check (
    category_group in (
      'Tops & Shirts',
      'Bottoms & Denim',
      'Kurtas & Ethnic',
      'Dresses',
      'Jackets & Activewear',
      'Footwear',
      'Innerwear & Lingerie'
    )
  ),
  clothing_category text not null default '',
  gender_age_group text not null check (gender_age_group in ('Men', 'Women', 'Kids', 'Unisex')),
  fit_standard text not null,
  measurement_unit text not null default 'cm' check (measurement_unit in ('cm', 'in')),
  country_sizing_system text not null default 'Global',
  source_url text not null default '' check (source_url = '' or source_url ~ '^https://'),
  source_note text not null,
  verification_status text not null default 'Pending Verification' check (
    verification_status in ('Officially Verified', 'Authorised Source', 'Pending Verification', 'Unavailable')
  ),
  is_demo_chart boolean not null default true,
  rows jsonb not null default '[]'::jsonb,
  last_updated_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_brand_size_charts_brand on public.brand_size_charts(brand_id);
create index if not exists idx_brand_size_charts_group on public.brand_size_charts(category_group);
create index if not exists idx_brand_size_charts_verification on public.brand_size_charts(verification_status);

drop trigger if exists trg_brand_size_charts_updated_at on public.brand_size_charts;
create trigger trg_brand_size_charts_updated_at
  before update on public.brand_size_charts
  for each row execute function public.handle_updated_at();

alter table public.brand_size_charts enable row level security;

drop policy if exists "Public read access to brand size charts" on public.brand_size_charts;
create policy "Public read access to brand size charts"
  on public.brand_size_charts for select
  using (true);

drop policy if exists "Admins manage brand size charts" on public.brand_size_charts;
create policy "Admins manage brand size charts"
  on public.brand_size_charts for all
  using (
    exists (
      select 1 from public.user_profiles
      where id = auth.uid() and role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.user_profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- 6. Normalized Brand-Platform Relationships Table
create table if not exists public.brand_platform_relationships (
  id text primary key,
  brand_id text not null references public.brand_directory(id) on delete cascade,
  platform_id text not null references public.shopping_retailers(id) on delete cascade,
  relationship_type text not null check (relationship_type in ('Official Storefront', 'Authorized Marketplace')),
  storefront_url text not null default '' check (storefront_url = '' or storefront_url ~ '^https://'),
  verification_status text not null default 'Verified' check (
    verification_status in ('Verified', 'Pending Verification', 'Unverified')
  ),
  last_verified_date date not null default current_date,
  created_at timestamptz not null default now(),
  unique(brand_id, platform_id)
);

create index if not exists idx_brand_platform_rel_brand on public.brand_platform_relationships(brand_id);
create index if not exists idx_brand_platform_rel_platform on public.brand_platform_relationships(platform_id);

alter table public.brand_platform_relationships enable row level security;

drop policy if exists "Public read access to brand platform relationships" on public.brand_platform_relationships;
create policy "Public read access to brand platform relationships"
  on public.brand_platform_relationships for select
  using (true);

drop policy if exists "Admins manage brand platform relationships" on public.brand_platform_relationships;
create policy "Admins manage brand platform relationships"
  on public.brand_platform_relationships for all
  using (
    exists (
      select 1 from public.user_profiles
      where id = auth.uid() and role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.user_profiles
      where id = auth.uid() and role = 'admin'
    )
  );
