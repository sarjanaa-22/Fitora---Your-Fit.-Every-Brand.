-- FITORA Phase 2: Supabase PostgreSQL Schema, Triggers & Row Level Security
-- Run this migration in your Supabase SQL Editor (Dashboard -> SQL Editor -> New Query)

create extension if not exists pgcrypto;

-- Shared updated_at trigger function
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. USER PROFILES
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) >= 1 and char_length(full_name) <= 100),
  email text not null check (char_length(email) >= 3 and char_length(email) <= 254),
  preferred_unit text not null default 'cm' check (preferred_unit in ('cm', 'in')),
  fit_preference text not null default 'Regular' check (fit_preference in ('Slim', 'Regular', 'Relaxed')),
  gender_focus text not null default 'All' check (gender_focus in ('Men', 'Women', 'All')),
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_user_profiles_updated_at on public.user_profiles;
create trigger trg_user_profiles_updated_at
  before update on public.user_profiles
  for each row execute function public.handle_updated_at();

-- Automatically create user_profiles row when a new auth.users account registers
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  derived_name text;
begin
  derived_name := coalesce(
    nullif(trim(new.raw_user_meta_data->>'full_name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'FITORA Member'
  );

  insert into public.user_profiles (id, full_name, email)
  values (new.id, left(derived_name, 100), coalesce(new.email, ''))
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(nullif(trim(public.user_profiles.full_name), ''), excluded.full_name);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. BODY MEASUREMENTS (Normalized in centimetres; measurement_unit records user display preference)
create table if not exists public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  height numeric(6,2) check (height is null or (height >= 40 and height <= 260)),
  weight numeric(6,2) check (weight is null or (weight >= 10 and weight <= 300)),
  chest numeric(6,2) check (chest is null or (chest >= 35 and chest <= 200)),
  waist numeric(6,2) check (waist is null or (waist >= 30 and waist <= 200)),
  hips numeric(6,2) check (hips is null or (hips >= 35 and hips <= 220)),
  shoulder numeric(6,2) check (shoulder is null or (shoulder >= 20 and shoulder <= 90)),
  inseam numeric(6,2) check (inseam is null or (inseam >= 25 and inseam <= 130)),
  measurement_unit text not null default 'cm' check (measurement_unit in ('cm', 'in')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_body_measurements_user_id on public.body_measurements(user_id);

drop trigger if exists trg_body_measurements_updated_at on public.body_measurements;
create trigger trg_body_measurements_updated_at
  before update on public.body_measurements
  for each row execute function public.handle_updated_at();

-- 3. SAVED PRODUCTS
create table if not exists public.saved_products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null,
  product_name text not null,
  brand_name text not null,
  platform_name text not null,
  official_url text not null check (official_url ~ '^https://'),
  price_display text not null default '',
  recommended_size text not null default '',
  created_at timestamptz not null default now(),
  unique(user_id, product_id)
);

create index if not exists idx_saved_products_user_id on public.saved_products(user_id);

-- 4. RECOMMENDATION HISTORY
create table if not exists public.recommendation_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  brand_id text not null,
  brand_name text not null,
  category text not null,
  fit_preference text not null check (fit_preference in ('Slim', 'Regular', 'Relaxed')),
  recommended_size text not null,
  alternative_size text not null default '',
  confidence_pct integer not null check (confidence_pct >= 0 and confidence_pct <= 100),
  confidence_label text not null,
  explanation text not null,
  is_pinned boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_recommendation_history_user_id on public.recommendation_history(user_id);

-- ============================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================

alter table public.user_profiles enable row level security;
alter table public.body_measurements enable row level security;
alter table public.saved_products enable row level security;
alter table public.recommendation_history enable row level security;

-- user_profiles policies
drop policy if exists "Users can view own profile" on public.user_profiles;
create policy "Users can view own profile"
  on public.user_profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.user_profiles;
create policy "Users can insert own profile"
  on public.user_profiles for insert
  with check (auth.uid() = id and role = 'user');

drop policy if exists "Users can update own profile" on public.user_profiles;
create policy "Users can update own profile"
  on public.user_profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from public.user_profiles where id = auth.uid()));

-- body_measurements policies
drop policy if exists "Users can view own measurements" on public.body_measurements;
create policy "Users can view own measurements"
  on public.body_measurements for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own measurements" on public.body_measurements;
create policy "Users can insert own measurements"
  on public.body_measurements for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own measurements" on public.body_measurements;
create policy "Users can update own measurements"
  on public.body_measurements for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own measurements" on public.body_measurements;
create policy "Users can delete own measurements"
  on public.body_measurements for delete
  using (auth.uid() = user_id);

-- saved_products policies
drop policy if exists "Users can view own saved products" on public.saved_products;
create policy "Users can view own saved products"
  on public.saved_products for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own saved products" on public.saved_products;
create policy "Users can insert own saved products"
  on public.saved_products for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own saved products" on public.saved_products;
create policy "Users can delete own saved products"
  on public.saved_products for delete
  using (auth.uid() = user_id);

-- recommendation_history policies
drop policy if exists "Users can view own recommendations" on public.recommendation_history;
create policy "Users can view own recommendations"
  on public.recommendation_history for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own recommendations" on public.recommendation_history;
create policy "Users can insert own recommendations"
  on public.recommendation_history for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own recommendations" on public.recommendation_history;
create policy "Users can update own recommendations"
  on public.recommendation_history for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own recommendations" on public.recommendation_history;
create policy "Users can delete own recommendations"
  on public.recommendation_history for delete
  using (auth.uid() = user_id);
