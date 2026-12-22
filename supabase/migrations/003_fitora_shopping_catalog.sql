-- FITORA Shopping Catalog & Retailer Integration Registry Migration
-- Safe additive migration: separates shared product/retailer catalog from private user measurements, saved_products, fit_feedback, and wardrobe_passport.
-- Run after 001_fitora_phase2_schema.sql and 002_fitora_intelligence_schema.sql in Supabase SQL Editor.

create extension if not exists pgcrypto;

-- 1. SHOPPING RETAILERS & LIVE FEED INTEGRATION REGISTRY
create table if not exists public.shopping_retailers (
  id text primary key,
  slug text not null unique,
  name text not null,
  market text not null check (market in ('India', 'International')),
  retailer_type text not null,
  official_url text not null check (official_url ~ '^https://'),
  search_url_template text not null check (search_url_template ~ '^https://'),
  api_type text not null,
  integration_status text not null check (
    integration_status in ('live_api', 'credentials_required', 'affiliate_network_only', 'unsupported_feed')
  ),
  auth_requirement text not null,
  disclosure_note text not null,
  last_checked_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.shopping_retailers enable row level security;

drop policy if exists "Public read access to shopping retailers" on public.shopping_retailers;
create policy "Public read access to shopping retailers"
  on public.shopping_retailers for select
  using (true);

-- 2. SHOPPING PRODUCTS CATALOG (Separated from private user tables)
create table if not exists public.shopping_products (
  id text primary key,
  slug text not null unique,
  name text not null,
  brand_id text not null,
  brand_name text not null,
  category text not null,
  chart_group text not null check (
    chart_group in ('Tops & Shirts', 'Bottoms & Denim', 'Kurtas & Ethnic', 'Dresses', 'Jackets & Activewear')
  ),
  gender text not null check (gender in ('Men', 'Women', 'Kids', 'Unisex')),
  retailer_id text not null references public.shopping_retailers(id) on delete cascade,
  retailer_name text not null,
  image_url text not null,
  description text not null,
  fabric_note text not null default '',
  price_display text not null,
  price_numeric numeric(12,2) not null check (price_numeric >= 0),
  currency text not null check (currency in ('INR', 'USD')),
  product_url text not null check (product_url ~ '^https://'),
  available_sizes jsonb not null default '[]'::jsonb,
  colors jsonb not null default '[]'::jsonb,
  popularity_score integer not null default 50 check (popularity_score >= 0 and popularity_score <= 100),
  comparison_group_key text,
  product_source text not null default 'demonstration_catalog' check (
    product_source in ('demonstration_catalog', 'affiliate_feed', 'official_api')
  ),
  is_live_price boolean not null default false,
  is_verified_listing boolean not null default false,
  last_updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_shopping_products_brand on public.shopping_products(brand_id);
create index if not exists idx_shopping_products_retailer on public.shopping_products(retailer_id);
create index if not exists idx_shopping_products_category on public.shopping_products(category);
create index if not exists idx_shopping_products_compare_group on public.shopping_products(comparison_group_key);

alter table public.shopping_products enable row level security;

drop policy if exists "Public read access to shopping products" on public.shopping_products;
create policy "Public read access to shopping products"
  on public.shopping_products for select
  using (true);

-- 3. Optional saved_products cross-link to retailer product metadata (non-destructive)
alter table public.saved_products
  add column if not exists category text not null default '',
  add column if not exists brand_id text not null default '',
  add column if not exists image_url text not null default '';
