-- FITORA Smart Shopping Intelligence & Price Comparison Engine Migration
-- Reuses saved_products, shopping_products, shopping_retailers, and user_profiles.
-- Run after 001 through 007 in Supabase SQL Editor.

create extension if not exists pgcrypto;

-- Safely extend saved_products with personal wishlist notes
alter table public.saved_products
  add column if not exists notes text not null default '';

-- 1. PRODUCT COMPARISONS
create table if not exists public.product_comparisons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 1 and char_length(title) <= 160),
  item_ids jsonb not null default '[]'::jsonb,
  comparison_mode text not null default 'live_products' check (comparison_mode in ('live_products', 'brand_guides')),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_product_comparisons_user_id
  on public.product_comparisons(user_id, created_at desc);

-- 2. PRICE WATCHLISTS
create table if not exists public.price_watchlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null,
  product_name text not null,
  brand_name text not null,
  platform_name text not null,
  target_price numeric(12,2) not null check (target_price > 0),
  currency text not null default 'INR' check (currency in ('INR', 'USD')),
  current_price numeric(12,2) check (current_price is null or current_price >= 0),
  official_url text not null default '' check (official_url = '' or official_url ~ '^https://'),
  status text not null default 'active' check (status in ('active', 'paused')),
  last_checked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, product_id)
);

create index if not exists idx_price_watchlists_user_status
  on public.price_watchlists(user_id, status, created_at desc);

drop trigger if exists trg_price_watchlists_updated_at on public.price_watchlists;
create trigger trg_price_watchlists_updated_at
  before update on public.price_watchlists
  for each row execute function public.handle_updated_at();

-- 3. PRICE HISTORY
create table if not exists public.price_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  watchlist_id uuid references public.price_watchlists(id) on delete cascade,
  product_id text not null,
  platform_name text not null,
  price_numeric numeric(12,2) not null check (price_numeric >= 0),
  currency text not null default 'INR' check (currency in ('INR', 'USD')),
  source text not null default 'manual_check' check (source in ('official_api', 'affiliate_feed', 'manual_check')),
  recorded_at timestamptz not null default now()
);

create index if not exists idx_price_history_user_product
  on public.price_history(user_id, product_id, recorded_at desc);

-- 4. SHOPPING ALERTS (Price drop notifications)
create table if not exists public.shopping_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  watchlist_id uuid references public.price_watchlists(id) on delete cascade,
  product_id text not null,
  product_name text not null,
  platform_name text not null,
  target_price numeric(12,2) not null,
  observed_price numeric(12,2) not null,
  currency text not null default 'INR' check (currency in ('INR', 'USD')),
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_shopping_alerts_user_read
  on public.shopping_alerts(user_id, is_read, created_at desc);

-- 5. SHOPPING COLLECTIONS
create table if not exists public.shopping_collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) >= 1 and char_length(name) <= 100),
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_shopping_collections_user_id
  on public.shopping_collections(user_id, created_at desc);

drop trigger if exists trg_shopping_collections_updated_at on public.shopping_collections;
create trigger trg_shopping_collections_updated_at
  before update on public.shopping_collections
  for each row execute function public.handle_updated_at();

-- 6. SHOPPING COLLECTION ITEMS
create table if not exists public.shopping_collection_items (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.shopping_collections(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null,
  product_name text not null,
  brand_name text not null,
  platform_name text not null default '',
  recommended_size text not null default '',
  price_display text not null default '',
  official_url text not null default '' check (official_url = '' or official_url ~ '^https://'),
  notes text not null default '',
  created_at timestamptz not null default now(),
  unique(collection_id, product_id)
);

create index if not exists idx_shopping_collection_items_collection
  on public.shopping_collection_items(collection_id);
create index if not exists idx_shopping_collection_items_user
  on public.shopping_collection_items(user_id);

-- 7. RECENTLY VIEWED PRODUCTS
create table if not exists public.recently_viewed_products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null,
  product_name text not null,
  brand_name text not null,
  platform_name text not null default '',
  category text not null default '',
  price_display text not null default '',
  official_url text not null default '' check (official_url = '' or official_url ~ '^https://'),
  viewed_at timestamptz not null default now(),
  unique(user_id, product_id)
);

create index if not exists idx_recently_viewed_products_user_viewed
  on public.recently_viewed_products(user_id, viewed_at desc);

-- ============================================================
-- ROW LEVEL SECURITY (STRICT USER ISOLATION)
-- ============================================================

alter table public.product_comparisons enable row level security;
alter table public.price_watchlists enable row level security;
alter table public.price_history enable row level security;
alter table public.shopping_alerts enable row level security;
alter table public.shopping_collections enable row level security;
alter table public.shopping_collection_items enable row level security;
alter table public.recently_viewed_products enable row level security;

drop policy if exists "Users manage own product comparisons" on public.product_comparisons;
create policy "Users manage own product comparisons"
  on public.product_comparisons for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own price watchlists" on public.price_watchlists;
create policy "Users manage own price watchlists"
  on public.price_watchlists for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own price history" on public.price_history;
create policy "Users manage own price history"
  on public.price_history for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own shopping alerts" on public.shopping_alerts;
create policy "Users manage own shopping alerts"
  on public.shopping_alerts for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own shopping collections" on public.shopping_collections;
create policy "Users manage own shopping collections"
  on public.shopping_collections for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own shopping collection items" on public.shopping_collection_items;
create policy "Users manage own shopping collection items"
  on public.shopping_collection_items for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own recently viewed products" on public.recently_viewed_products;
create policy "Users manage own recently viewed products"
  on public.recently_viewed_products for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Allow authenticated users to update notes on their own saved_products
drop policy if exists "Users can update own saved products" on public.saved_products;
create policy "Users can update own saved products"
  on public.saved_products for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
