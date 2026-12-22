-- =========================================================================
-- FITORA Migration 015: Five Core Flagship Features Schema Repair
-- Scoped strictly to:
--   1. FIT DNA – Personal Fit Identity
--   2. Universal Size Intelligence
--   3. Explainable Fit Prediction & Risk Alerts
--   4. AI Personal Fashion Assistant
--   5. Fit Memory
--
-- SAFETY GUARANTEES:
--   - Strictly additive & idempotent (safe on blank or partially migrated DBs)
--   - Does NOT drop any tables, truncate data, or delete any user rows
--   - Preserves existing Supabase Auth & Google Sign-In accounts
--   - Does NOT create shopping, price tracking, retailer, support, or admin tables
--   - Does NOT disable Row Level Security (RLS) on any table
--   - Ends with PostgREST schema cache reload
--
-- DO NOT run automatically from app code. Review and execute manually in:
--   Supabase Dashboard -> SQL Editor -> New Query
-- =========================================================================

create extension if not exists pgcrypto;

-- -------------------------------------------------------------------------
-- 0. SHARED UTILITY FUNCTIONS
-- -------------------------------------------------------------------------

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.generate_fit_dna_code()
returns text
language sql
volatile
set search_path = public
as $$
  select 'FDNA-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
$$;

-- =========================================================================
-- FEATURE 1: FIT DNA – PERSONAL FIT IDENTITY
-- Tables: user_profiles, body_measurements, measurement_history
-- =========================================================================

-- 1.1 user_profiles (links to Supabase auth.users / Google Sign-In)
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) >= 1 and char_length(full_name) <= 100),
  email text not null check (char_length(email) >= 3 and char_length(email) <= 254),
  preferred_unit text not null default 'cm' check (preferred_unit in ('cm', 'in')),
  fit_preference text not null default 'Regular' check (fit_preference in ('Slim', 'Regular', 'Relaxed', 'Oversized')),
  gender_focus text not null default 'All' check (gender_focus in ('Men', 'Women', 'All')),
  fit_dna_code text unique default public.generate_fit_dna_code(),
  last_active_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_profiles
  add column if not exists preferred_unit text not null default 'cm',
  add column if not exists fit_preference text not null default 'Regular',
  add column if not exists gender_focus text not null default 'All',
  add column if not exists fit_dna_code text,
  add column if not exists last_active_at timestamptz not null default now(),
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

alter table public.user_profiles
  alter column fit_dna_code set default public.generate_fit_dna_code();

-- Ensure fit_dna_code is unique without creating duplicate indexes on rerun
do $$
begin
  if not exists (
    select 1
    from pg_constraint c
    join pg_attribute a
      on a.attrelid = c.conrelid
     and a.attnum = any(c.conkey)
    where c.conrelid = 'public.user_profiles'::regclass
      and c.contype = 'u'
      and array_length(c.conkey, 1) = 1
      and a.attname = 'fit_dna_code'
  ) then
    create unique index if not exists idx_user_profiles_fit_dna_code_unique
      on public.user_profiles(fit_dna_code)
      where fit_dna_code is not null;
  end if;
end $$;

-- Backfill missing Fit DNA codes on existing rows
update public.user_profiles
set fit_dna_code = public.generate_fit_dna_code()
where fit_dna_code is null;

-- Safely backfill profiles for existing auth.users accounts (e.g., Google Sign-In)
insert into public.user_profiles (id, full_name, email, fit_dna_code)
select
  u.id,
  left(coalesce(
    nullif(trim(u.raw_user_meta_data->>'full_name'), ''),
    nullif(trim(u.raw_user_meta_data->>'name'), ''),
    nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
    'FITORA Member'
  ), 100),
  left(coalesce(u.email, ''), 254),
  public.generate_fit_dna_code()
from auth.users u
where char_length(coalesce(u.email, '')) >= 3
  and not exists (
    select 1 from public.user_profiles p where p.id = u.id
  )
on conflict (id) do nothing;

-- Align fit_preference, preferred_unit, and gender_focus check constraints safely
do $$
declare
  c_name text;
begin
  for c_name in
    select conname
    from pg_constraint
    where conrelid = 'public.user_profiles'::regclass
      and contype = 'c'
      and (
        pg_get_constraintdef(oid) ilike '%preferred_unit%'
        or pg_get_constraintdef(oid) ilike '%fit_preference%'
        or pg_get_constraintdef(oid) ilike '%gender_focus%'
      )
  loop
    execute format('alter table public.user_profiles drop constraint if exists %I', c_name);
  end loop;
end $$;

alter table public.user_profiles
  add constraint user_profiles_preferred_unit_valid
    check (preferred_unit in ('cm', 'in')),
  add constraint user_profiles_fit_preference_valid
    check (fit_preference in ('Slim', 'Regular', 'Relaxed', 'Oversized')),
  add constraint user_profiles_gender_focus_valid
    check (gender_focus in ('Men', 'Women', 'All'));

drop trigger if exists trg_user_profiles_updated_at on public.user_profiles;
create trigger trg_user_profiles_updated_at
  before update on public.user_profiles
  for each row execute function public.handle_updated_at();

-- Auto-create profile row for new email/password and Google OAuth sign-ups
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
    nullif(trim(new.raw_user_meta_data->>'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'FITORA Member'
  );

  insert into public.user_profiles (id, full_name, email, fit_dna_code)
  values (
    new.id,
    left(derived_name, 100),
    left(coalesce(new.email, ''), 254),
    public.generate_fit_dna_code()
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(nullif(trim(public.user_profiles.full_name), ''), excluded.full_name),
        fit_dna_code = coalesce(public.user_profiles.fit_dna_code, excluded.fit_dna_code);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.user_profiles enable row level security;

drop policy if exists "Users can view own profile" on public.user_profiles;
create policy "Users can view own profile"
  on public.user_profiles for select to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can delete own profile" on public.user_profiles;
create policy "Users can delete own profile"
  on public.user_profiles for delete to authenticated
  using (auth.uid() = id);

-- Conditional INSERT/UPDATE RLS: locks legacy role/account_status columns ONLY if they
-- already exist on an older database; never creates unnecessary admin columns on a clean DB.
do $$
declare
  has_role boolean;
  has_status boolean;
begin
  select exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'user_profiles' and column_name = 'role'
  ) into has_role;

  select exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'user_profiles' and column_name = 'account_status'
  ) into has_status;

  execute 'drop policy if exists "Users can insert own profile" on public.user_profiles';
  execute 'drop policy if exists "Users can update own profile" on public.user_profiles';

  if has_role and has_status then
    execute $fn$
      create or replace function public.get_current_user_role()
      returns text language sql stable security definer set search_path = public
      as $body$ select role from public.user_profiles where id = auth.uid(); $body$;
    $fn$;
    execute $fn$
      create or replace function public.get_current_user_account_status()
      returns text language sql stable security definer set search_path = public
      as $body$ select account_status from public.user_profiles where id = auth.uid(); $body$;
    $fn$;
    execute 'revoke all on function public.get_current_user_role() from public, anon';
    execute 'revoke all on function public.get_current_user_account_status() from public, anon';
    execute 'grant execute on function public.get_current_user_role() to authenticated, service_role';
    execute 'grant execute on function public.get_current_user_account_status() to authenticated, service_role';

    execute $pol$
      create policy "Users can insert own profile"
        on public.user_profiles for insert to authenticated
        with check (auth.uid() = id and role = 'user' and account_status = 'active');
    $pol$;
    execute $pol$
      create policy "Users can update own profile"
        on public.user_profiles for update to authenticated
        using (auth.uid() = id)
        with check (
          auth.uid() = id
          and role = coalesce(public.get_current_user_role(), 'user')
          and account_status = coalesce(public.get_current_user_account_status(), 'active')
        );
    $pol$;
  else
    execute $pol$
      create policy "Users can insert own profile"
        on public.user_profiles for insert to authenticated
        with check (auth.uid() = id);
    $pol$;
    execute $pol$
      create policy "Users can update own profile"
        on public.user_profiles for update to authenticated
        using (auth.uid() = id)
        with check (auth.uid() = id);
    $pol$;
  end if;
end $$;

-- 1.2 body_measurements (all 17 metrics, aligned bounds, unique per user)
create table if not exists public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  measurement_category text default 'Womens',
  height numeric(6,2),
  weight numeric(6,2),
  chest numeric(6,2),
  bust numeric(6,2),
  underbust numeric(6,2),
  waist numeric(6,2),
  hips numeric(6,2),
  shoulder numeric(6,2),
  neck numeric(6,2),
  sleeve_length numeric(6,2),
  arm_circumference numeric(6,2),
  inseam numeric(6,2),
  thigh numeric(6,2),
  foot_length numeric(5,2),
  foot_width numeric(5,2),
  measurement_unit text not null default 'cm',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.body_measurements
  add column if not exists measurement_category text default 'Womens',
  add column if not exists height numeric(6,2),
  add column if not exists weight numeric(6,2),
  add column if not exists chest numeric(6,2),
  add column if not exists bust numeric(6,2),
  add column if not exists underbust numeric(6,2),
  add column if not exists waist numeric(6,2),
  add column if not exists hips numeric(6,2),
  add column if not exists shoulder numeric(6,2),
  add column if not exists neck numeric(6,2),
  add column if not exists sleeve_length numeric(6,2),
  add column if not exists arm_circumference numeric(6,2),
  add column if not exists inseam numeric(6,2),
  add column if not exists thigh numeric(6,2),
  add column if not exists foot_length numeric(5,2),
  add column if not exists foot_width numeric(5,2),
  add column if not exists measurement_unit text not null default 'cm',
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

do $$
declare
  c_name text;
begin
  for c_name in
    select conname
    from pg_constraint
    where conrelid = 'public.body_measurements'::regclass
      and contype = 'c'
  loop
    execute format('alter table public.body_measurements drop constraint if exists %I', c_name);
  end loop;
end $$;

alter table public.body_measurements
  add constraint body_measurements_category_valid
    check (measurement_category is null or measurement_category in ('Womens', 'Mens', 'Footwear', 'General')),
  add constraint body_measurements_height_valid
    check (height is null or (height >= 40 and height <= 260)),
  add constraint body_measurements_weight_valid
    check (weight is null or (weight >= 10 and weight <= 300)),
  add constraint body_measurements_chest_valid
    check (chest is null or (chest >= 35 and chest <= 200)),
  add constraint body_measurements_bust_valid
    check (bust is null or (bust >= 35 and bust <= 200)),
  add constraint body_measurements_underbust_valid
    check (underbust is null or (underbust >= 35 and underbust <= 180)),
  add constraint body_measurements_waist_valid
    check (waist is null or (waist >= 30 and waist <= 200)),
  add constraint body_measurements_hips_valid
    check (hips is null or (hips >= 35 and hips <= 220)),
  add constraint body_measurements_shoulder_valid
    check (shoulder is null or (shoulder >= 20 and shoulder <= 90)),
  add constraint body_measurements_neck_valid
    check (neck is null or (neck >= 20 and neck <= 70)),
  add constraint body_measurements_sleeve_valid
    check (sleeve_length is null or (sleeve_length >= 30 and sleeve_length <= 105)),
  add constraint body_measurements_arm_circ_valid
    check (arm_circumference is null or (arm_circumference >= 14 and arm_circumference <= 80)),
  add constraint body_measurements_inseam_valid
    check (inseam is null or (inseam >= 25 and inseam <= 130)),
  add constraint body_measurements_thigh_valid
    check (thigh is null or (thigh >= 25 and thigh <= 120)),
  add constraint body_measurements_foot_length_valid
    check (foot_length is null or (foot_length >= 10 and foot_length <= 38)),
  add constraint body_measurements_foot_width_valid
    check (foot_width is null or (foot_width >= 5 and foot_width <= 20)),
  add constraint body_measurements_unit_valid
    check (measurement_unit in ('cm', 'in'));

-- Ensure upsert(..., { onConflict: 'user_id' }) always has a unique index/constraint
do $$
begin
  if not exists (
    select 1
    from pg_constraint c
    join pg_attribute a
      on a.attrelid = c.conrelid
     and a.attnum = any(c.conkey)
    where c.conrelid = 'public.body_measurements'::regclass
      and c.contype = 'u'
      and array_length(c.conkey, 1) = 1
      and a.attname = 'user_id'
  ) then
    create unique index if not exists idx_body_measurements_user_id_unique
      on public.body_measurements(user_id);
  end if;
end $$;

drop trigger if exists trg_body_measurements_updated_at on public.body_measurements;
create trigger trg_body_measurements_updated_at
  before update on public.body_measurements
  for each row execute function public.handle_updated_at();

alter table public.body_measurements enable row level security;

drop policy if exists "Users can view own measurements" on public.body_measurements;
drop policy if exists "Users can insert own measurements" on public.body_measurements;
drop policy if exists "Users can update own measurements" on public.body_measurements;
drop policy if exists "Users can delete own measurements" on public.body_measurements;
drop policy if exists "body_measurements_owner_select" on public.body_measurements;
drop policy if exists "body_measurements_owner_insert" on public.body_measurements;
drop policy if exists "body_measurements_owner_update" on public.body_measurements;
drop policy if exists "body_measurements_owner_delete" on public.body_measurements;

create policy "body_measurements_owner_select"
  on public.body_measurements for select to authenticated
  using (auth.uid() = user_id);
create policy "body_measurements_owner_insert"
  on public.body_measurements for insert to authenticated
  with check (auth.uid() = user_id);
create policy "body_measurements_owner_update"
  on public.body_measurements for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
create policy "body_measurements_owner_delete"
  on public.body_measurements for delete to authenticated
  using (auth.uid() = user_id);

-- 1.3 measurement_history (timestamped snapshots for tracking fit changes over time)
create table if not exists public.measurement_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  measurement_category text default 'Womens',
  height numeric(6,2),
  weight numeric(6,2),
  chest numeric(6,2),
  bust numeric(6,2),
  underbust numeric(6,2),
  waist numeric(6,2),
  hips numeric(6,2),
  shoulder numeric(6,2),
  neck numeric(6,2),
  sleeve_length numeric(6,2),
  arm_circumference numeric(6,2),
  inseam numeric(6,2),
  thigh numeric(6,2),
  foot_length numeric(5,2),
  foot_width numeric(5,2),
  measurement_unit text not null default 'cm',
  note text not null default '',
  recorded_at timestamptz not null default now()
);

alter table public.measurement_history
  add column if not exists measurement_category text default 'Womens',
  add column if not exists height numeric(6,2),
  add column if not exists weight numeric(6,2),
  add column if not exists chest numeric(6,2),
  add column if not exists bust numeric(6,2),
  add column if not exists underbust numeric(6,2),
  add column if not exists waist numeric(6,2),
  add column if not exists hips numeric(6,2),
  add column if not exists shoulder numeric(6,2),
  add column if not exists neck numeric(6,2),
  add column if not exists sleeve_length numeric(6,2),
  add column if not exists arm_circumference numeric(6,2),
  add column if not exists inseam numeric(6,2),
  add column if not exists thigh numeric(6,2),
  add column if not exists foot_length numeric(5,2),
  add column if not exists foot_width numeric(5,2),
  add column if not exists measurement_unit text not null default 'cm',
  add column if not exists note text not null default '',
  add column if not exists recorded_at timestamptz not null default now();

do $$
declare
  c_name text;
begin
  for c_name in
    select conname
    from pg_constraint
    where conrelid = 'public.measurement_history'::regclass
      and contype = 'c'
  loop
    execute format('alter table public.measurement_history drop constraint if exists %I', c_name);
  end loop;
end $$;

alter table public.measurement_history
  add constraint measurement_history_category_valid
    check (measurement_category is null or measurement_category in ('Womens', 'Mens', 'Footwear', 'General')),
  add constraint measurement_history_unit_valid
    check (measurement_unit in ('cm', 'in'));

create index if not exists idx_measurement_history_user_recorded
  on public.measurement_history(user_id, recorded_at desc);

alter table public.measurement_history enable row level security;

drop policy if exists "Users can view own measurement history" on public.measurement_history;
drop policy if exists "Users can insert own measurement history" on public.measurement_history;
drop policy if exists "Users can update own measurement history" on public.measurement_history;
drop policy if exists "Users can delete own measurement history" on public.measurement_history;
drop policy if exists "measurement_history_owner_delete" on public.measurement_history;

create policy "Users can view own measurement history"
  on public.measurement_history for select to authenticated
  using (auth.uid() = user_id);
create policy "Users can insert own measurement history"
  on public.measurement_history for insert to authenticated
  with check (auth.uid() = user_id);
create policy "Users can update own measurement history"
  on public.measurement_history for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
create policy "measurement_history_owner_delete"
  on public.measurement_history for delete to authenticated
  using (auth.uid() = user_id);

-- =========================================================================
-- FEATURE 2: UNIVERSAL SIZE INTELLIGENCE
-- Tables: brand_directory, brand_size_charts, size_comparison_history
-- =========================================================================

-- 2.1 brand_directory (public read-only brand catalog for size lookup)
create table if not exists public.brand_directory (
  id text primary key,
  slug text not null unique,
  name text not null,
  logo_url text not null default '',
  official_website text not null default '' check (official_website = '' or official_website ~ '^https://'),
  country_of_origin text not null default '',
  market text not null check (market in ('India', 'International')),
  brand_category text not null check (
    brand_category in ('International Fashion', 'Indian Fashion', 'Footwear & Sportswear', 'Luxury & Premium', 'Innerwear & Activewear', 'Kidswear')
  ),
  brand_categories jsonb not null default '[]'::jsonb,
  entity_role text not null default 'Fashion Brand',
  parent_brand_id text references public.brand_directory(id) on delete set null,
  tier text not null default 'Standard',
  supported_categories jsonb not null default '[]'::jsonb,
  gender_age_groups jsonb not null default '["Men", "Women"]'::jsonb,
  sizing_systems jsonb not null default '["IN", "US", "UK", "EU"]'::jsonb,
  description text not null default '',
  fit_notes text not null default '',
  verification_status text not null default 'Verified' check (verification_status in ('Verified', 'Pending Verification', 'Unverified')),
  last_verified_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_brand_directory_updated_at on public.brand_directory;
create trigger trg_brand_directory_updated_at
  before update on public.brand_directory
  for each row execute function public.handle_updated_at();

alter table public.brand_directory enable row level security;
drop policy if exists "Public read access to brand directory" on public.brand_directory;
create policy "Public read access to brand directory"
  on public.brand_directory for select using (true);

-- 2.2 brand_size_charts (public read-only verified size charts)
create table if not exists public.brand_size_charts (
  id text primary key,
  brand_id text not null references public.brand_directory(id) on delete cascade,
  category_group text not null check (
    category_group in ('Tops & Shirts', 'Bottoms & Denim', 'Kurtas & Ethnic', 'Dresses', 'Jackets & Activewear', 'Footwear', 'Innerwear & Lingerie')
  ),
  clothing_category text not null default '',
  gender_age_group text not null check (gender_age_group in ('Men', 'Women', 'Kids', 'Unisex')),
  fit_standard text not null,
  measurement_unit text not null default 'cm' check (measurement_unit in ('cm', 'in')),
  country_sizing_system text not null default 'US / UK / EU / IN',
  source_url text not null default '' check (source_url = '' or source_url ~ '^https://'),
  source_note text not null default '',
  verification_status text not null default 'Verified',
  last_verified_date date default current_date,
  is_demo_chart boolean not null default true,
  rows jsonb not null default '[]'::jsonb,
  last_updated_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$
declare
  c_name text;
begin
  for c_name in
    select conname
    from pg_constraint
    where conrelid = 'public.brand_size_charts'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%verification_status%'
  loop
    execute format('alter table public.brand_size_charts drop constraint if exists %I', c_name);
  end loop;
end $$;

alter table public.brand_size_charts
  add column if not exists last_verified_date date default current_date,
  add constraint brand_size_charts_verification_status_valid
  check (
    verification_status in (
      'Verified', 'Partially Available', 'Not Available', 'Needs Verification',
      'Officially Verified', 'Authorised Source', 'Pending Verification', 'Unavailable'
    )
  );

create index if not exists idx_brand_size_charts_brand_group
  on public.brand_size_charts(brand_id, category_group, gender_age_group);

drop trigger if exists trg_brand_size_charts_updated_at on public.brand_size_charts;
create trigger trg_brand_size_charts_updated_at
  before update on public.brand_size_charts
  for each row execute function public.handle_updated_at();

alter table public.brand_size_charts enable row level security;
drop policy if exists "Public read access to brand size charts" on public.brand_size_charts;
create policy "Public read access to brand size charts"
  on public.brand_size_charts for select using (true);

-- 2.3 size_comparison_history (saved cross-brand size comparisons per user)
create table if not exists public.size_comparison_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  selected_category text not null,
  gender_age_group text not null default 'Unisex' check (gender_age_group in ('Men', 'Women', 'Kids', 'Unisex')),
  sizing_system text not null default 'IN' check (sizing_system in ('IN', 'US', 'UK', 'EU', 'JP', 'CM')),
  fit_preference text not null default 'Regular' check (fit_preference in ('Slim', 'Regular', 'Relaxed', 'Oversized')),
  selected_brands jsonb not null default '[]'::jsonb,
  recommended_sizes jsonb not null default '{}'::jsonb,
  measurement_references jsonb not null default '{}'::jsonb,
  explanations jsonb not null default '{}'::jsonb,
  data_sources jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_size_comparison_history_user_created
  on public.size_comparison_history(user_id, created_at desc);

alter table public.size_comparison_history enable row level security;

drop policy if exists "Users can view own size comparison history" on public.size_comparison_history;
drop policy if exists "Users can insert own size comparison history" on public.size_comparison_history;
drop policy if exists "Users can update own size comparison history" on public.size_comparison_history;
drop policy if exists "Users can delete own size comparison history" on public.size_comparison_history;

create policy "Users can view own size comparison history"
  on public.size_comparison_history for select to authenticated using (auth.uid() = user_id);
create policy "Users can insert own size comparison history"
  on public.size_comparison_history for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can update own size comparison history"
  on public.size_comparison_history for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own size comparison history"
  on public.size_comparison_history for delete to authenticated using (auth.uid() = user_id);

-- =========================================================================
-- FEATURE 3: EXPLAINABLE FIT PREDICTION & RISK ALERTS
-- Tables: recommendation_history
-- =========================================================================

create table if not exists public.recommendation_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  brand_id text not null,
  brand_name text not null,
  category text not null,
  fit_preference text not null check (fit_preference in ('Slim', 'Regular', 'Relaxed', 'Oversized')),
  recommended_size text not null,
  alternative_size text not null default '',
  confidence_pct integer not null check (confidence_pct >= 0 and confidence_pct <= 100),
  confidence_label text not null,
  explanation text not null,
  influencing_metrics jsonb not null default '[]'::jsonb,
  uncertainty_notes jsonb not null default '[]'::jsonb,
  fit_risk_alerts jsonb not null default '[]'::jsonb,
  is_pinned boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.recommendation_history
  add column if not exists influencing_metrics jsonb not null default '[]'::jsonb,
  add column if not exists uncertainty_notes jsonb not null default '[]'::jsonb,
  add column if not exists fit_risk_alerts jsonb not null default '[]'::jsonb;

create index if not exists idx_recommendation_history_user_created
  on public.recommendation_history(user_id, created_at desc);

alter table public.recommendation_history enable row level security;

drop policy if exists "Users can view own recommendations" on public.recommendation_history;
drop policy if exists "Users can insert own recommendations" on public.recommendation_history;
drop policy if exists "Users can update own recommendations" on public.recommendation_history;
drop policy if exists "Users can delete own recommendations" on public.recommendation_history;

create policy "Users can view own recommendations"
  on public.recommendation_history for select to authenticated using (auth.uid() = user_id);
create policy "Users can insert own recommendations"
  on public.recommendation_history for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can update own recommendations"
  on public.recommendation_history for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own recommendations"
  on public.recommendation_history for delete to authenticated using (auth.uid() = user_id);

-- =========================================================================
-- FEATURE 4: AI PERSONAL FASHION ASSISTANT
-- Tables: fashion_profiles, ai_conversations, ai_messages,
--         styling_history, saved_outfits, outfit_items, style_feedback
-- =========================================================================

-- 4.1 fashion_profiles (PK is user_id)
create table if not exists public.fashion_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferred_styles jsonb not null default '[]'::jsonb,
  favourite_colours jsonb not null default '[]'::jsonb,
  preferred_categories jsonb not null default '[]'::jsonb,
  preferred_brand_ids jsonb not null default '[]'::jsonb,
  preferred_occasions jsonb not null default '[]'::jsonb,
  budget_min numeric(12,2) check (budget_min is null or budget_min >= 0),
  budget_max numeric(12,2) check (budget_max is null or budget_max >= 0),
  budget_currency text not null default 'INR' check (budget_currency in ('INR', 'USD')),
  style_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_fashion_profiles_updated_at on public.fashion_profiles;
create trigger trg_fashion_profiles_updated_at
  before update on public.fashion_profiles
  for each row execute function public.handle_updated_at();

alter table public.fashion_profiles enable row level security;
drop policy if exists "Users manage own fashion profile" on public.fashion_profiles;
create policy "Users manage own fashion profile"
  on public.fashion_profiles for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 4.2 ai_conversations (multi-turn AI conversation threads)
create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New Styling Conversation'
    check (char_length(trim(title)) >= 1 and char_length(title) <= 160),
  occasion text,
  styles jsonb not null default '[]'::jsonb,
  is_favourite boolean not null default false,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_ai_conversations_user_updated
  on public.ai_conversations(user_id, updated_at desc);

drop trigger if exists trg_ai_conversations_updated_at on public.ai_conversations;
create trigger trg_ai_conversations_updated_at
  before update on public.ai_conversations
  for each row execute function public.handle_updated_at();

alter table public.ai_conversations enable row level security;
drop policy if exists "Users view own AI conversations" on public.ai_conversations;
drop policy if exists "Users create own AI conversations" on public.ai_conversations;
drop policy if exists "Users update own AI conversations" on public.ai_conversations;
drop policy if exists "Users delete own AI conversations" on public.ai_conversations;

create policy "Users view own AI conversations"
  on public.ai_conversations for select to authenticated using (auth.uid() = user_id);
create policy "Users create own AI conversations"
  on public.ai_conversations for insert to authenticated with check (auth.uid() = user_id);
create policy "Users update own AI conversations"
  on public.ai_conversations for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users delete own AI conversations"
  on public.ai_conversations for delete to authenticated using (auth.uid() = user_id);

-- 4.3 ai_messages (individual messages scoped to user & owned conversation)
create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null check (char_length(trim(content)) >= 1 and char_length(content) <= 8000),
  recommended_outfits jsonb not null default '[]'::jsonb,
  fit_context_snapshot jsonb not null default '{}'::jsonb,
  ai_used boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_messages_conversation_created
  on public.ai_messages(conversation_id, created_at asc);
create index if not exists idx_ai_messages_user_created
  on public.ai_messages(user_id, created_at desc);

create or replace function public.touch_ai_conversation_updated_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.ai_conversations
  set updated_at = now()
  where id = new.conversation_id
    and user_id = new.user_id;
  return new;
end;
$$;

drop trigger if exists trg_ai_messages_touch_conversation on public.ai_messages;
create trigger trg_ai_messages_touch_conversation
  after insert on public.ai_messages
  for each row execute function public.touch_ai_conversation_updated_at();

alter table public.ai_messages enable row level security;
drop policy if exists "Users view own AI messages" on public.ai_messages;
drop policy if exists "Users insert own AI messages" on public.ai_messages;
drop policy if exists "Users update own AI messages" on public.ai_messages;
drop policy if exists "Users delete own AI messages" on public.ai_messages;

create policy "Users view own AI messages"
  on public.ai_messages for select to authenticated
  using (auth.uid() = user_id);
create policy "Users insert own AI messages"
  on public.ai_messages for insert to authenticated
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.ai_conversations c
      where c.id = conversation_id and c.user_id = auth.uid()
    )
  );
create policy "Users update own AI messages"
  on public.ai_messages for update to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.ai_conversations c
      where c.id = conversation_id and c.user_id = auth.uid()
    )
  );
create policy "Users delete own AI messages"
  on public.ai_messages for delete to authenticated
  using (auth.uid() = user_id);

-- 4.4 styling_history (matches existing FITORA frontend/server queries)
create table if not exists public.styling_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_type text not null check (entry_type in ('chat', 'outfit_recommendation', 'occasion_look', 'colour_combination')),
  user_prompt text not null,
  assistant_reply text not null,
  occasion text,
  styles jsonb not null default '[]'::jsonb,
  recommended_outfits jsonb not null default '[]'::jsonb,
  is_favourite boolean not null default false,
  ai_used boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_styling_history_user_created
  on public.styling_history(user_id, created_at desc);

alter table public.styling_history enable row level security;
drop policy if exists "Users manage own styling history" on public.styling_history;
create policy "Users manage own styling history"
  on public.styling_history for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 4.5 saved_outfits (saved styling looks)
create table if not exists public.saved_outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 1 and char_length(title) <= 160),
  collection_name text not null default 'My Looks' check (char_length(collection_name) <= 100),
  occasion text not null default 'Everyday wear',
  styles jsonb not null default '[]'::jsonb,
  colour_palette jsonb not null default '[]'::jsonb,
  notes text not null default '',
  ai_generated boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_saved_outfits_user_created
  on public.saved_outfits(user_id, created_at desc);

drop trigger if exists trg_saved_outfits_updated_at on public.saved_outfits;
create trigger trg_saved_outfits_updated_at
  before update on public.saved_outfits
  for each row execute function public.handle_updated_at();

alter table public.saved_outfits enable row level security;
drop policy if exists "Users manage own saved outfits" on public.saved_outfits;
create policy "Users manage own saved outfits"
  on public.saved_outfits for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 4.6 outfit_items (items belonging to saved_outfits; no retailer FK required)
create table if not exists public.outfit_items (
  id uuid primary key default gen_random_uuid(),
  outfit_id uuid not null references public.saved_outfits(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  slot_label text not null,
  category_group text not null,
  item_title text not null,
  preferred_color text not null default '',
  color_hex text not null default '#D8CBB8',
  brand_id text not null default '',
  brand_name text not null default '',
  recommended_size text not null default '',
  alternative_size text,
  size_confidence_label text not null default '',
  size_status_note text not null default '',
  fit_guidance text not null default '',
  matched_product_id text,
  matched_product_price text,
  matched_product_source text not null default 'brand_storefront_guide',
  platform_name text not null default '',
  official_url text not null default '' check (official_url = '' or official_url ~ '^https://'),
  search_url text not null default '' check (search_url = '' or search_url ~ '^https://'),
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_outfit_items_outfit_id on public.outfit_items(outfit_id);
create index if not exists idx_outfit_items_user_id on public.outfit_items(user_id);

alter table public.outfit_items enable row level security;
drop policy if exists "Users manage own outfit items" on public.outfit_items;
create policy "Users manage own outfit items"
  on public.outfit_items for all to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.saved_outfits o
      where o.id = outfit_id and o.user_id = auth.uid()
    )
  );

-- 4.7 style_feedback (user ratings on AI replies & saved outfits)
create table if not exists public.style_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  history_id uuid references public.styling_history(id) on delete set null,
  outfit_id uuid references public.saved_outfits(id) on delete set null,
  conversation_id uuid references public.ai_conversations(id) on delete set null,
  rating text not null check (rating in ('helpful', 'not_helpful', 'loved')),
  notes text not null default '',
  created_at timestamptz not null default now()
);

alter table public.style_feedback
  add column if not exists conversation_id uuid references public.ai_conversations(id) on delete set null;

create index if not exists idx_style_feedback_user_id on public.style_feedback(user_id);
create index if not exists idx_style_feedback_history on public.style_feedback(history_id);
create index if not exists idx_style_feedback_outfit on public.style_feedback(outfit_id);
create index if not exists idx_style_feedback_conversation on public.style_feedback(conversation_id);

alter table public.style_feedback enable row level security;
drop policy if exists "Users manage own style feedback" on public.style_feedback;
create policy "Users manage own style feedback"
  on public.style_feedback for all to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (history_id is null or exists (select 1 from public.styling_history h where h.id = history_id and h.user_id = auth.uid()))
    and (outfit_id is null or exists (select 1 from public.saved_outfits o where o.id = outfit_id and o.user_id = auth.uid()))
    and (conversation_id is null or exists (select 1 from public.ai_conversations c where c.id = conversation_id and c.user_id = auth.uid()))
  );

-- =========================================================================
-- FEATURE 5: FIT MEMORY
-- Tables: fit_feedback, wardrobe_passport
-- Directly feeds future size recommendations in sizingEngine.ts without
-- altering the user's saved body measurements.
-- =========================================================================

-- 5.1 fit_feedback
create table if not exists public.fit_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  brand_id text not null,
  brand_name text not null,
  category text not null,
  product_id text,
  product_name text,
  recommendation_id text,
  rating integer check (rating is null or (rating >= 1 and rating <= 5)),
  fit_issue_detail text not null default '',
  recommended_size text not null,
  worn_size text not null,
  feedback_type text not null,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.fit_feedback
  add column if not exists recommendation_id text,
  add column if not exists rating integer,
  add column if not exists fit_issue_detail text not null default '',
  add column if not exists updated_at timestamptz not null default now();

do $$
declare
  c_name text;
begin
  for c_name in
    select conname
    from pg_constraint
    where conrelid = 'public.fit_feedback'::regclass
      and contype = 'c'
      and (
        pg_get_constraintdef(oid) ilike '%feedback_type%'
        or pg_get_constraintdef(oid) ilike '%rating%'
      )
  loop
    execute format('alter table public.fit_feedback drop constraint if exists %I', c_name);
  end loop;
end $$;

alter table public.fit_feedback
  add constraint fit_feedback_rating_valid
    check (rating is null or (rating >= 1 and rating <= 5)),
  add constraint fit_feedback_type_valid
    check (
      lower(feedback_type) in (
        'too tight',
        'too loose',
        'perfect fit',
        'too long',
        'too short',
        'comfortable',
        'not comfortable',
        'uncomfortable',
        'other fit issue'
      )
    );

-- Optimized index for brand/category Fit Memory lookups inside sizing recommendations
create index if not exists idx_fit_feedback_user_brand_cat
  on public.fit_feedback(user_id, brand_id, category, created_at desc);

drop trigger if exists trg_fit_feedback_updated_at on public.fit_feedback;
create trigger trg_fit_feedback_updated_at
  before update on public.fit_feedback
  for each row execute function public.handle_updated_at();

alter table public.fit_feedback enable row level security;

drop policy if exists "Users can view own fit feedback" on public.fit_feedback;
drop policy if exists "Users can insert own fit feedback" on public.fit_feedback;
drop policy if exists "Users can update own fit feedback" on public.fit_feedback;
drop policy if exists "Users can delete own fit feedback" on public.fit_feedback;

create policy "Users can view own fit feedback"
  on public.fit_feedback for select to authenticated using (auth.uid() = user_id);
create policy "Users can insert own fit feedback"
  on public.fit_feedback for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can update own fit feedback"
  on public.fit_feedback for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own fit feedback"
  on public.fit_feedback for delete to authenticated using (auth.uid() = user_id);

-- 5.2 wardrobe_passport (owned garments & fit outcomes linked to Fit Memory)
create table if not exists public.wardrobe_passport (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  brand_id text not null,
  brand_name text not null,
  platform_name text not null default '',
  category text not null,
  product_name text not null,
  size_worn text not null,
  fit_outcome text not null,
  official_url text not null default '' check (official_url = '' or official_url ~ '^https://'),
  notes text not null default '',
  purchased_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

do $$
declare
  c_name text;
begin
  for c_name in
    select conname
    from pg_constraint
    where conrelid = 'public.wardrobe_passport'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%fit_outcome%'
  loop
    execute format('alter table public.wardrobe_passport drop constraint if exists %I', c_name);
  end loop;
end $$;

alter table public.wardrobe_passport
  add constraint wardrobe_passport_fit_outcome_valid
    check (
      lower(fit_outcome) in (
        'perfect fit',
        'comfortable',
        'too tight',
        'too loose',
        'too long',
        'too short',
        'not comfortable',
        'uncomfortable',
        'other fit issue'
      )
    );

create index if not exists idx_wardrobe_passport_user_id
  on public.wardrobe_passport(user_id, created_at desc);

alter table public.wardrobe_passport enable row level security;

drop policy if exists "Users can view own wardrobe passport" on public.wardrobe_passport;
drop policy if exists "Users can insert own wardrobe passport" on public.wardrobe_passport;
drop policy if exists "Users can update own wardrobe passport" on public.wardrobe_passport;
drop policy if exists "Users can delete own wardrobe passport" on public.wardrobe_passport;

create policy "Users can view own wardrobe passport"
  on public.wardrobe_passport for select to authenticated using (auth.uid() = user_id);
create policy "Users can insert own wardrobe passport"
  on public.wardrobe_passport for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can update own wardrobe passport"
  on public.wardrobe_passport for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own wardrobe passport"
  on public.wardrobe_passport for delete to authenticated using (auth.uid() = user_id);

-- =========================================================================
-- 6. EXPLICIT GRANTS, REALTIME PUBLICATION & SCHEMA CACHE RELOAD
-- =========================================================================

grant usage on schema public to anon, authenticated, service_role;

grant select on
  public.brand_directory,
  public.brand_size_charts
to anon, authenticated, service_role;

grant select, insert, update, delete on
  public.user_profiles,
  public.body_measurements,
  public.measurement_history,
  public.size_comparison_history,
  public.recommendation_history,
  public.fashion_profiles,
  public.ai_conversations,
  public.ai_messages,
  public.styling_history,
  public.saved_outfits,
  public.outfit_items,
  public.style_feedback,
  public.fit_feedback,
  public.wardrobe_passport
to authenticated, service_role;

-- Idempotent Realtime publication for live cross-tab/cross-device sync
do $$
declare
  tbl text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach tbl in array array[
      'body_measurements',
      'measurement_history',
      'size_comparison_history',
      'recommendation_history',
      'ai_conversations',
      'ai_messages',
      'styling_history',
      'fit_feedback'
    ] loop
      if exists (
        select 1 from information_schema.tables
        where table_schema = 'public' and table_name = tbl
      ) then
        begin
          execute format('alter publication supabase_realtime add table public.%I', tbl);
        exception
          when duplicate_object then null;
        end;
      end if;
    end loop;
  end if;
end $$;

-- Refresh PostgREST schema cache so newly created tables/columns are visible immediately
notify pgrst, 'reload schema';
