-- =========================================================================
-- FITORA Migration 013: Complete Idempotent Database Repair & Schema Sync
-- Safe on both blank Supabase databases (when 001-012 were never run) and
-- partially migrated databases. Never drops or deletes existing user rows.
-- Run in Supabase Dashboard -> SQL Editor -> New Query.
-- =========================================================================

create extension if not exists pgcrypto;

-- -------------------------------------------------------------------------
-- 1. SHARED HELPER FUNCTIONS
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

-- -------------------------------------------------------------------------
-- 2. USER PROFILES + SIGNUP TRIGGER
-- -------------------------------------------------------------------------

create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) >= 1 and char_length(full_name) <= 100),
  email text not null check (char_length(email) >= 3 and char_length(email) <= 254),
  preferred_unit text not null default 'cm' check (preferred_unit in ('cm', 'in')),
  fit_preference text not null default 'Regular' check (fit_preference in ('Slim', 'Regular', 'Relaxed', 'Oversized')),
  gender_focus text not null default 'All' check (gender_focus in ('Men', 'Women', 'All')),
  role text not null default 'user' check (role in ('user', 'admin')),
  account_status text not null default 'active' check (account_status in ('active', 'suspended', 'deactivated')),
  fit_dna_code text unique,
  last_active_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.user_profiles
  add column if not exists fit_dna_code text unique,
  add column if not exists account_status text not null default 'active',
  add column if not exists last_active_at timestamptz not null default now();

alter table public.user_profiles
  alter column fit_dna_code set default public.generate_fit_dna_code();

update public.user_profiles
set fit_dna_code = public.generate_fit_dna_code()
where fit_dna_code is null;

-- Backfill profiles safely for any auth.users accounts created before this migration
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
        pg_get_constraintdef(oid) ilike '%fit_preference%'
        or pg_get_constraintdef(oid) ilike '%account_status%'
      )
  loop
    execute format('alter table public.user_profiles drop constraint if exists %I', c_name);
  end loop;
end $$;

alter table public.user_profiles
  add constraint user_profiles_fit_preference_valid
    check (fit_preference in ('Slim', 'Regular', 'Relaxed', 'Oversized')),
  add constraint user_profiles_account_status_valid
    check (account_status in ('active', 'suspended', 'deactivated'));

create index if not exists idx_user_profiles_role_status
  on public.user_profiles(role, account_status);

drop trigger if exists trg_user_profiles_updated_at on public.user_profiles;
create trigger trg_user_profiles_updated_at
  before update on public.user_profiles
  for each row execute function public.handle_updated_at();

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
  values (new.id, left(derived_name, 100), coalesce(new.email, ''), public.generate_fit_dna_code())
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

drop policy if exists "Users can insert own profile" on public.user_profiles;
create policy "Users can insert own profile"
  on public.user_profiles for insert to authenticated
  with check (auth.uid() = id and role = 'user' and account_status = 'active');

-- Non-recursive SECURITY DEFINER helpers so user_profiles UPDATE RLS never recurses
create or replace function public.get_current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.user_profiles where id = auth.uid();
$$;

create or replace function public.get_current_user_account_status()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select account_status from public.user_profiles where id = auth.uid();
$$;

revoke all on function public.get_current_user_role() from public, anon;
revoke all on function public.get_current_user_account_status() from public, anon;
grant execute on function public.get_current_user_role() to authenticated, service_role;
grant execute on function public.get_current_user_account_status() to authenticated, service_role;

drop policy if exists "Users can update own profile" on public.user_profiles;
create policy "Users can update own profile"
  on public.user_profiles for update to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = coalesce(public.get_current_user_role(), 'user')
    and account_status = coalesce(public.get_current_user_account_status(), 'active')
  );

drop policy if exists "Users can delete own profile" on public.user_profiles;
create policy "Users can delete own profile"
  on public.user_profiles for delete to authenticated
  using (auth.uid() = id);

-- -------------------------------------------------------------------------
-- 3. BODY MEASUREMENTS & MEASUREMENT HISTORY (All 17 metrics + aligned bounds)
-- -------------------------------------------------------------------------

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
  add column if not exists bust numeric(6,2),
  add column if not exists underbust numeric(6,2),
  add column if not exists neck numeric(6,2),
  add column if not exists sleeve_length numeric(6,2),
  add column if not exists arm_circumference numeric(6,2),
  add column if not exists thigh numeric(6,2),
  add column if not exists foot_length numeric(5,2),
  add column if not exists foot_width numeric(5,2);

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

-- measurement_history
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
  add column if not exists bust numeric(6,2),
  add column if not exists underbust numeric(6,2),
  add column if not exists neck numeric(6,2),
  add column if not exists sleeve_length numeric(6,2),
  add column if not exists arm_circumference numeric(6,2),
  add column if not exists thigh numeric(6,2),
  add column if not exists foot_length numeric(5,2),
  add column if not exists foot_width numeric(5,2);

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

-- -------------------------------------------------------------------------
-- 4. WISHLIST, FIT HISTORY, WARDROBE, RECOMMENDATIONS, SIZE COMPARISONS
-- -------------------------------------------------------------------------

create table if not exists public.saved_products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null,
  product_name text not null,
  brand_name text not null,
  platform_name text not null,
  official_url text not null check (official_url = '' or official_url ~ '^https://'),
  price_display text not null default '',
  recommended_size text not null default '',
  category text not null default '',
  brand_id text not null default '',
  image_url text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  unique(user_id, product_id)
);

alter table public.saved_products
  add column if not exists category text not null default '',
  add column if not exists brand_id text not null default '',
  add column if not exists image_url text not null default '',
  add column if not exists notes text not null default '';

create index if not exists idx_saved_products_user_id on public.saved_products(user_id);

alter table public.saved_products enable row level security;

drop policy if exists "Users can view own saved products" on public.saved_products;
drop policy if exists "Users can insert own saved products" on public.saved_products;
drop policy if exists "Users can update own saved products" on public.saved_products;
drop policy if exists "Users can delete own saved products" on public.saved_products;

create policy "Users can view own saved products"
  on public.saved_products for select to authenticated using (auth.uid() = user_id);
create policy "Users can insert own saved products"
  on public.saved_products for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can update own saved products"
  on public.saved_products for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own saved products"
  on public.saved_products for delete to authenticated using (auth.uid() = user_id);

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

create index if not exists idx_recommendation_history_user_id
  on public.recommendation_history(user_id);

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

create index if not exists idx_fit_feedback_user_brand
  on public.fit_feedback(user_id, brand_id, category);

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
  official_url text not null default '',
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
drop policy if exists "Users can delete own size comparison history" on public.size_comparison_history;

create policy "Users can view own size comparison history"
  on public.size_comparison_history for select to authenticated using (auth.uid() = user_id);
create policy "Users can insert own size comparison history"
  on public.size_comparison_history for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can delete own size comparison history"
  on public.size_comparison_history for delete to authenticated using (auth.uid() = user_id);

-- -------------------------------------------------------------------------
-- 5. AI PERSONAL FASHION STYLIST TABLES
-- -------------------------------------------------------------------------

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

create index if not exists idx_saved_outfits_user_id on public.saved_outfits(user_id);

drop trigger if exists trg_saved_outfits_updated_at on public.saved_outfits;
create trigger trg_saved_outfits_updated_at
  before update on public.saved_outfits
  for each row execute function public.handle_updated_at();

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

create index if not exists idx_styling_history_user_id on public.styling_history(user_id);

create table if not exists public.style_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  history_id uuid references public.styling_history(id) on delete set null,
  outfit_id uuid references public.saved_outfits(id) on delete set null,
  rating text not null check (rating in ('helpful', 'not_helpful', 'loved')),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_style_feedback_user_id on public.style_feedback(user_id);
create index if not exists idx_style_feedback_history on public.style_feedback(history_id);
create index if not exists idx_style_feedback_outfit on public.style_feedback(outfit_id);

alter table public.fashion_profiles enable row level security;
alter table public.saved_outfits enable row level security;
alter table public.outfit_items enable row level security;
alter table public.styling_history enable row level security;
alter table public.style_feedback enable row level security;

drop policy if exists "Users manage own fashion profile" on public.fashion_profiles;
create policy "Users manage own fashion profile"
  on public.fashion_profiles for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own saved outfits" on public.saved_outfits;
create policy "Users manage own saved outfits"
  on public.saved_outfits for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own outfit items" on public.outfit_items;
create policy "Users manage own outfit items"
  on public.outfit_items for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own styling history" on public.styling_history;
create policy "Users manage own styling history"
  on public.styling_history for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own style feedback" on public.style_feedback;
create policy "Users manage own style feedback"
  on public.style_feedback for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- -------------------------------------------------------------------------
-- 6. SMART SHOPPING INTELLIGENCE, WATCHLISTS & COLLECTIONS
-- -------------------------------------------------------------------------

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
create index if not exists idx_price_history_watchlist
  on public.price_history(watchlist_id);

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
create index if not exists idx_shopping_alerts_watchlist
  on public.shopping_alerts(watchlist_id);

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

alter table public.product_comparisons enable row level security;
alter table public.price_watchlists enable row level security;
alter table public.price_history enable row level security;
alter table public.shopping_alerts enable row level security;
alter table public.shopping_collections enable row level security;
alter table public.shopping_collection_items enable row level security;
alter table public.recently_viewed_products enable row level security;

drop policy if exists "Users manage own product comparisons" on public.product_comparisons;
create policy "Users manage own product comparisons"
  on public.product_comparisons for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own price watchlists" on public.price_watchlists;
create policy "Users manage own price watchlists"
  on public.price_watchlists for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own price history" on public.price_history;
create policy "Users manage own price history"
  on public.price_history for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own shopping alerts" on public.shopping_alerts;
create policy "Users manage own shopping alerts"
  on public.shopping_alerts for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own shopping collections" on public.shopping_collections;
create policy "Users manage own shopping collections"
  on public.shopping_collections for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own shopping collection items" on public.shopping_collection_items;
create policy "Users manage own shopping collection items"
  on public.shopping_collection_items for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own recently viewed products" on public.recently_viewed_products;
create policy "Users manage own recently viewed products"
  on public.recently_viewed_products for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- -------------------------------------------------------------------------
-- 7. PUBLIC READ-ONLY CATALOG & PLATFORM SETTINGS TABLES
-- -------------------------------------------------------------------------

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
  platform_type text not null default 'Multi-Brand Marketplace',
  supported_categories jsonb not null default '[]'::jsonb,
  api_available boolean not null default false,
  affiliate_integration_status text not null default 'Available – Not Configured',
  product_feed_status text not null default 'Not Configured',
  integration_display_status text not null default 'External Search Only' check (
    integration_display_status in ('Connected', 'Available – Not Configured', 'External Search Only', 'Unsupported', 'Error')
  ),
  availability_note text not null default '',
  last_checked_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.shopping_retailers enable row level security;
drop policy if exists "Public read access to shopping retailers" on public.shopping_retailers;
create policy "Public read access to shopping retailers"
  on public.shopping_retailers for select using (true);

create table if not exists public.shopping_products (
  id text primary key,
  slug text not null unique,
  name text not null,
  brand_id text not null,
  brand_name text not null,
  category text not null,
  chart_group text not null check (
    chart_group in ('Tops & Shirts', 'Bottoms & Denim', 'Kurtas & Ethnic', 'Dresses', 'Jackets & Activewear', 'Footwear', 'Innerwear & Lingerie')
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

alter table public.shopping_products enable row level security;
drop policy if exists "Public read access to shopping products" on public.shopping_products;
create policy "Public read access to shopping products"
  on public.shopping_products for select using (true);

create table if not exists public.catalog_overrides (
  id text primary key,
  entity_type text not null check (
    entity_type in ('brand', 'platform', 'brand_platform', 'category', 'product', 'size_chart')
  ),
  payload jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.catalog_overrides enable row level security;
drop policy if exists "Public read access to catalog overrides" on public.catalog_overrides;
create policy "Public read access to catalog overrides"
  on public.catalog_overrides for select using (true);

create table if not exists public.brand_directory (
  id text primary key,
  slug text not null unique,
  name text not null,
  logo_url text not null default '',
  official_website text not null check (official_website ~ '^https://'),
  country_of_origin text not null,
  market text not null check (market in ('India', 'International')),
  brand_category text not null check (
    brand_category in ('International Fashion', 'Indian Fashion', 'Footwear & Sportswear', 'Luxury & Premium', 'Innerwear & Activewear', 'Kidswear')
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
  verification_status text not null default 'Verified' check (verification_status in ('Verified', 'Pending Verification', 'Unverified')),
  last_verified_date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.brand_directory enable row level security;
drop policy if exists "Public read access to brand directory" on public.brand_directory;
create policy "Public read access to brand directory"
  on public.brand_directory for select using (true);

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
  source_note text not null,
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

alter table public.brand_size_charts enable row level security;
drop policy if exists "Public read access to brand size charts" on public.brand_size_charts;
create policy "Public read access to brand size charts"
  on public.brand_size_charts for select using (true);

create table if not exists public.brand_platform_relationships (
  id text primary key,
  brand_id text not null references public.brand_directory(id) on delete cascade,
  platform_id text not null references public.shopping_retailers(id) on delete cascade,
  relationship_type text not null check (relationship_type in ('Official Storefront', 'Authorized Marketplace')),
  storefront_url text not null default '' check (storefront_url = '' or storefront_url ~ '^https://'),
  verification_status text not null default 'Verified' check (verification_status in ('Verified', 'Pending Verification', 'Unverified')),
  last_verified_date date not null default current_date,
  created_at timestamptz not null default now(),
  unique(brand_id, platform_id)
);

alter table public.brand_platform_relationships enable row level security;
drop policy if exists "Public read access to brand platform relationships" on public.brand_platform_relationships;
create policy "Public read access to brand platform relationships"
  on public.brand_platform_relationships for select using (true);

create table if not exists public.platform_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  description text not null default '',
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_platform_settings_updated_at on public.platform_settings;
create trigger trg_platform_settings_updated_at
  before update on public.platform_settings
  for each row execute function public.handle_updated_at();

insert into public.platform_settings (key, value, description)
values (
  'global_config',
  '{
    "defaultSizingSystem": "IN",
    "allowNewRegistrations": true,
    "aiStylistEnabled": true,
    "maintenanceNotice": "",
    "supportContactNote": "Submit support inquiries from Account Settings or Help & Support.",
    "showExternalSearchGuides": true
  }'::jsonb,
  'Global FITORA non-secret platform behaviour settings'
)
on conflict (key) do nothing;

alter table public.platform_settings enable row level security;
drop policy if exists "Public read platform settings" on public.platform_settings;
create policy "Public read platform settings"
  on public.platform_settings for select using (true);

-- -------------------------------------------------------------------------
-- 8. CUSTOMER SUPPORT, TICKETS, FEEDBACK, FEATURE REQUESTS & NOTIFICATIONS
-- -------------------------------------------------------------------------

create table if not exists public.support_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  user_email text not null default '',
  subject text not null check (char_length(trim(subject)) >= 3 and char_length(subject) <= 160),
  category text not null default 'general' check (
    category in ('general', 'size_chart_report', 'broken_link', 'account_privacy', 'integration')
  ),
  message text not null check (char_length(trim(message)) >= 5 and char_length(message) <= 2000),
  status text not null default 'open' check (status in ('open', 'in_review', 'resolved', 'closed')),
  admin_notes text not null default '',
  resolved_by uuid references auth.users(id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_support_requests_user_id
  on public.support_requests(user_id, created_at desc);

drop trigger if exists trg_support_requests_updated_at on public.support_requests;
create trigger trg_support_requests_updated_at
  before update on public.support_requests
  for each row execute function public.handle_updated_at();

alter table public.support_requests enable row level security;
drop policy if exists "Users view own support requests" on public.support_requests;
drop policy if exists "Users create own support requests" on public.support_requests;
create policy "Users view own support requests"
  on public.support_requests for select to authenticated using (auth.uid() = user_id);
create policy "Users create own support requests"
  on public.support_requests for insert to authenticated with check (auth.uid() = user_id);

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_code text not null unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  user_email text not null default '',
  subject text not null check (char_length(trim(subject)) >= 3 and char_length(subject) <= 180),
  category text not null check (
    category in (
      'Account & Login', 'Measurement Profile', 'Size Recommendation',
      'Brand & Size Chart', 'Product & Shopping', 'AI Stylist',
      'Wishlist & Saved Items', 'Payment or Retailer Redirect', 'Technical Issue', 'Other'
    )
  ),
  description text not null check (char_length(trim(description)) >= 10 and char_length(description) <= 4000),
  priority text not null default 'Medium' check (priority in ('Low', 'Medium', 'High', 'Urgent')),
  status text not null default 'Open' check (status in ('Open', 'In Progress', 'Waiting for User', 'Resolved', 'Closed')),
  assigned_to uuid references auth.users(id) on delete set null,
  assigned_email text not null default '',
  first_response_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_support_tickets_user_created
  on public.support_tickets(user_id, created_at desc);

drop trigger if exists trg_support_tickets_updated_at on public.support_tickets;
create trigger trg_support_tickets_updated_at
  before update on public.support_tickets
  for each row execute function public.handle_updated_at();

create table if not exists public.support_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  sender_id uuid references auth.users(id) on delete set null,
  sender_role text not null check (sender_role in ('user', 'admin')),
  sender_label text not null default 'User',
  message text not null check (char_length(trim(message)) >= 1 and char_length(message) <= 3000),
  created_at timestamptz not null default now()
);

create index if not exists idx_support_messages_ticket_created
  on public.support_messages(ticket_id, created_at asc);

create table if not exists public.bug_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 4 and char_length(title) <= 180),
  description text not null check (char_length(trim(description)) >= 10 and char_length(description) <= 4000),
  affected_page text not null check (char_length(trim(affected_page)) >= 2 and char_length(affected_page) <= 120),
  device_info_json jsonb not null default '{}'::jsonb,
  device_consented boolean not null default false,
  status text not null default 'Open' check (status in ('Open', 'Investigating', 'Fixed', 'Closed')),
  admin_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bug_reports_user_created
  on public.bug_reports(user_id, created_at desc);

drop trigger if exists trg_bug_reports_updated_at on public.bug_reports;
create trigger trg_bug_reports_updated_at
  before update on public.bug_reports
  for each row execute function public.handle_updated_at();

create table if not exists public.support_attachments (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid references public.support_tickets(id) on delete cascade,
  bug_report_id uuid references public.bug_reports(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  file_name text not null check (char_length(trim(file_name)) >= 1 and char_length(file_name) <= 180),
  mime_type text not null check (mime_type in ('image/png', 'image/jpeg', 'image/webp')),
  byte_size integer not null check (byte_size > 0 and byte_size <= 524288),
  data_url text not null,
  created_at timestamptz not null default now(),
  constraint support_attachments_parent_check check (ticket_id is not null or bug_report_id is not null)
);

create table if not exists public.customer_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (
    category in (
      'Overall Experience', 'Size Recommendation Accuracy', 'AI Stylist Usefulness',
      'Product Discovery', 'Shopping Experience', 'Website Usability'
    )
  ),
  rating integer not null check (rating >= 1 and rating <= 5),
  written_feedback text not null check (char_length(trim(written_feedback)) >= 3 and char_length(written_feedback) <= 2500),
  suggestions text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_customer_feedback_user_created
  on public.customer_feedback(user_id, created_at desc);

create table if not exists public.feature_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 4 and char_length(title) <= 160),
  normalized_title text not null unique,
  problem_statement text not null check (char_length(trim(problem_statement)) >= 10 and char_length(problem_statement) <= 2500),
  category text not null check (
    category in (
      'Size & Fit Intelligence', 'Brand & Size Charts', 'AI Personal Stylist',
      'Smart Shopping & Deals', 'Wardrobe & Collections', 'Account & Accessibility', 'Other'
    )
  ),
  status text not null default 'Submitted' check (
    status in ('Submitted', 'Under Review', 'Planned', 'In Development', 'Released', 'Not Planned')
  ),
  is_public boolean not null default true,
  vote_count integer not null default 0 check (vote_count >= 0),
  admin_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_feature_requests_public_votes
  on public.feature_requests(is_public, vote_count desc, created_at desc);

drop trigger if exists trg_feature_requests_updated_at on public.feature_requests;
create trigger trg_feature_requests_updated_at
  before update on public.feature_requests
  for each row execute function public.handle_updated_at();

create table if not exists public.feature_request_votes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.feature_requests(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint feature_request_votes_unique unique (request_id, user_id)
);

create or replace function public.sync_feature_request_vote_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_id uuid;
begin
  target_id := coalesce(new.request_id, old.request_id);
  update public.feature_requests
  set vote_count = (
    select count(*)::integer
    from public.feature_request_votes
    where request_id = target_id
  )
  where id = target_id;
  return null;
end;
$$;

drop trigger if exists trg_feature_request_votes_sync on public.feature_request_votes;
create trigger trg_feature_request_votes_sync
  after insert or delete on public.feature_request_votes
  for each row execute function public.sync_feature_request_vote_count();

create table if not exists public.support_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (
    category in (
      'support_ticket_update', 'support_reply', 'feedback_confirmation',
      'feature_request_update', 'support_announcement'
    )
  ),
  title text not null,
  message text not null,
  action_view text not null default 'support-tickets',
  reference_id text not null default '',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_support_notifications_user_created
  on public.support_notifications(user_id, created_at desc);

alter table public.support_tickets enable row level security;
alter table public.support_messages enable row level security;
alter table public.bug_reports enable row level security;
alter table public.support_attachments enable row level security;
alter table public.customer_feedback enable row level security;
alter table public.feature_requests enable row level security;
alter table public.feature_request_votes enable row level security;
alter table public.support_notifications enable row level security;

drop policy if exists "Users view own support tickets" on public.support_tickets;
drop policy if exists "Users create own support tickets" on public.support_tickets;
drop policy if exists "Admins manage support tickets" on public.support_tickets;
create policy "Users view own support tickets"
  on public.support_tickets for select to authenticated using (auth.uid() = user_id);
create policy "Users create own support tickets"
  on public.support_tickets for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Ticket participants view messages" on public.support_messages;
drop policy if exists "Ticket participants insert messages" on public.support_messages;
create policy "Ticket participants view messages"
  on public.support_messages for select to authenticated
  using (exists (select 1 from public.support_tickets st where st.id = ticket_id and st.user_id = auth.uid()));
create policy "Ticket participants insert messages"
  on public.support_messages for insert to authenticated
  with check (
    sender_role = 'user'
    and sender_id = auth.uid()
    and exists (select 1 from public.support_tickets st where st.id = ticket_id and st.user_id = auth.uid())
  );

drop policy if exists "Users view own bug reports" on public.bug_reports;
drop policy if exists "Users create own bug reports" on public.bug_reports;
drop policy if exists "Admins update bug reports" on public.bug_reports;
create policy "Users view own bug reports"
  on public.bug_reports for select to authenticated using (auth.uid() = user_id);
create policy "Users create own bug reports"
  on public.bug_reports for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users view own support attachments" on public.support_attachments;
drop policy if exists "Users upload own support attachments" on public.support_attachments;
create policy "Users view own support attachments"
  on public.support_attachments for select to authenticated using (auth.uid() = user_id);
create policy "Users upload own support attachments"
  on public.support_attachments for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users view own customer feedback" on public.customer_feedback;
drop policy if exists "Users submit own customer feedback" on public.customer_feedback;
create policy "Users view own customer feedback"
  on public.customer_feedback for select to authenticated using (auth.uid() = user_id);
create policy "Users submit own customer feedback"
  on public.customer_feedback for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Authenticated view public or own feature requests" on public.feature_requests;
drop policy if exists "Users submit own feature requests" on public.feature_requests;
drop policy if exists "Admins update feature requests" on public.feature_requests;
create policy "Authenticated view public or own feature requests"
  on public.feature_requests for select to authenticated using (is_public = true or auth.uid() = user_id);
create policy "Users submit own feature requests"
  on public.feature_requests for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users view feature request votes" on public.feature_request_votes;
drop policy if exists "Users cast own feature request vote" on public.feature_request_votes;
drop policy if exists "Users remove own feature request vote" on public.feature_request_votes;
create policy "Users view feature request votes"
  on public.feature_request_votes for select to authenticated using (auth.uid() = user_id);
create policy "Users cast own feature request vote"
  on public.feature_request_votes for insert to authenticated with check (auth.uid() = user_id);
create policy "Users remove own feature request vote"
  on public.feature_request_votes for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "Users view own support notifications" on public.support_notifications;
drop policy if exists "Users mark own support notifications read" on public.support_notifications;
drop policy if exists "Users or admins create support notifications" on public.support_notifications;
create policy "Users view own support notifications"
  on public.support_notifications for select to authenticated using (auth.uid() = user_id);
create policy "Users mark own support notifications read"
  on public.support_notifications for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users or admins create support notifications"
  on public.support_notifications for insert to authenticated with check (auth.uid() = user_id);

-- -------------------------------------------------------------------------
-- 9. EXPLICIT SCHEMA GRANTS & POSTGREST SCHEMA CACHE RELOAD
-- -------------------------------------------------------------------------

grant usage on schema public to anon, authenticated, service_role;

grant select on
  public.shopping_retailers,
  public.shopping_products,
  public.catalog_overrides,
  public.brand_directory,
  public.brand_size_charts,
  public.brand_platform_relationships,
  public.platform_settings
to anon, authenticated, service_role;

grant select, insert, update, delete on
  public.user_profiles,
  public.body_measurements,
  public.measurement_history,
  public.saved_products,
  public.recommendation_history,
  public.fit_feedback,
  public.wardrobe_passport,
  public.size_comparison_history,
  public.fashion_profiles,
  public.saved_outfits,
  public.outfit_items,
  public.styling_history,
  public.style_feedback,
  public.product_comparisons,
  public.price_watchlists,
  public.price_history,
  public.shopping_alerts,
  public.shopping_collections,
  public.shopping_collection_items,
  public.recently_viewed_products,
  public.support_requests,
  public.support_tickets,
  public.support_messages,
  public.bug_reports,
  public.support_attachments,
  public.customer_feedback,
  public.feature_requests,
  public.feature_request_votes,
  public.support_notifications
to authenticated, service_role;

-- -------------------------------------------------------------------------
-- 10. SUPABASE REALTIME PUBLICATION (idempotent) & SCHEMA CACHE RELOAD
-- -------------------------------------------------------------------------

do $$
declare
  tbl text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach tbl in array array[
      'body_measurements',
      'measurement_history',
      'fit_feedback',
      'recommendation_history',
      'size_comparison_history',
      'styling_history'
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

notify pgrst, 'reload schema';
