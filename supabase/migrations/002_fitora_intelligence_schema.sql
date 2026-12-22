-- FITORA Phase 3 / Fit Intelligence Schema Migration
-- Safe additive migration: reuses existing tables and preserves existing user data.
-- Run this after 001_fitora_phase2_schema.sql in your Supabase SQL Editor.

create extension if not exists pgcrypto;

-- Helper to generate a unique non-PII FIT DNA identifier
create or replace function public.generate_fit_dna_code()
returns text
language sql
volatile
as $$
  select 'FDNA-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
$$;

-- 1. Extend user_profiles with fit_dna_code and 'Oversized' fit preference
alter table public.user_profiles
  add column if not exists fit_dna_code text unique;

update public.user_profiles
set fit_dna_code = public.generate_fit_dna_code()
where fit_dna_code is null;

do $$
declare
  c_name text;
begin
  for c_name in
    select conname
    from pg_constraint
    where conrelid = 'public.user_profiles'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%fit_preference%'
  loop
    execute format('alter table public.user_profiles drop constraint if exists %I', c_name);
  end loop;
end $$;

alter table public.user_profiles
  add constraint user_profiles_fit_preference_valid
  check (fit_preference in ('Slim', 'Regular', 'Relaxed', 'Oversized'));

-- Update handle_new_user trigger to assign fit_dna_code automatically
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

-- 2. Extend recommendation_history for Oversized fit + transparent explanation metadata
do $$
declare
  c_name text;
begin
  for c_name in
    select conname
    from pg_constraint
    where conrelid = 'public.recommendation_history'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%fit_preference%'
  loop
    execute format('alter table public.recommendation_history drop constraint if exists %I', c_name);
  end loop;
end $$;

alter table public.recommendation_history
  add constraint recommendation_history_fit_preference_valid
  check (fit_preference in ('Slim', 'Regular', 'Relaxed', 'Oversized'));

alter table public.recommendation_history
  add column if not exists influencing_metrics jsonb not null default '[]'::jsonb,
  add column if not exists uncertainty_notes jsonb not null default '[]'::jsonb,
  add column if not exists fit_risk_alerts jsonb not null default '[]'::jsonb;

-- 3. MEASUREMENT HISTORY (Append-only evolution timeline; never overwrites historical snapshots)
create table if not exists public.measurement_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  height numeric(6,2) check (height is null or (height >= 40 and height <= 260)),
  weight numeric(6,2) check (weight is null or (weight >= 10 and weight <= 300)),
  chest numeric(6,2) check (chest is null or (chest >= 35 and chest <= 200)),
  waist numeric(6,2) check (waist is null or (waist >= 30 and waist <= 200)),
  hips numeric(6,2) check (hips is null or (hips >= 35 and hips <= 220)),
  shoulder numeric(6,2) check (shoulder is null or (shoulder >= 20 and shoulder <= 90)),
  inseam numeric(6,2) check (inseam is null or (inseam >= 25 and inseam <= 130)),
  measurement_unit text not null default 'cm' check (measurement_unit in ('cm', 'in')),
  note text not null default '',
  recorded_at timestamptz not null default now()
);

create index if not exists idx_measurement_history_user_recorded
  on public.measurement_history(user_id, recorded_at desc);

alter table public.measurement_history enable row level security;

drop policy if exists "Users can view own measurement history" on public.measurement_history;
create policy "Users can view own measurement history"
  on public.measurement_history for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own measurement history" on public.measurement_history;
create policy "Users can insert own measurement history"
  on public.measurement_history for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own measurement history" on public.measurement_history;
create policy "Users can delete own measurement history"
  on public.measurement_history for delete
  using (auth.uid() = user_id);

-- 4. FIT FEEDBACK (Fit Memory: stores post-purchase/try-on feedback without altering body measurements)
create table if not exists public.fit_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  brand_id text not null,
  brand_name text not null,
  category text not null,
  product_id text,
  product_name text,
  recommended_size text not null,
  worn_size text not null,
  feedback_type text not null check (
    feedback_type in (
      'Too tight',
      'Too loose',
      'Perfect fit',
      'Too long',
      'Too short',
      'Comfortable',
      'Not comfortable'
    )
  ),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_fit_feedback_user_brand
  on public.fit_feedback(user_id, brand_id, category);

alter table public.fit_feedback enable row level security;

drop policy if exists "Users can view own fit feedback" on public.fit_feedback;
create policy "Users can view own fit feedback"
  on public.fit_feedback for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own fit feedback" on public.fit_feedback;
create policy "Users can insert own fit feedback"
  on public.fit_feedback for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own fit feedback" on public.fit_feedback;
create policy "Users can delete own fit feedback"
  on public.fit_feedback for delete
  using (auth.uid() = user_id);

-- 5. WARDROBE PASSPORT (My Fit Passport personal brand & garment fit ledger)
create table if not exists public.wardrobe_passport (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  brand_id text not null,
  brand_name text not null,
  platform_name text not null default '',
  category text not null,
  product_name text not null,
  size_worn text not null,
  fit_outcome text not null check (
    fit_outcome in (
      'Perfect fit',
      'Comfortable',
      'Too tight',
      'Too loose',
      'Too long',
      'Too short',
      'Not comfortable'
    )
  ),
  official_url text not null default '',
  notes text not null default '',
  purchased_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_wardrobe_passport_user_id
  on public.wardrobe_passport(user_id, created_at desc);

alter table public.wardrobe_passport enable row level security;

drop policy if exists "Users can view own wardrobe passport" on public.wardrobe_passport;
create policy "Users can view own wardrobe passport"
  on public.wardrobe_passport for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own wardrobe passport" on public.wardrobe_passport;
create policy "Users can insert own wardrobe passport"
  on public.wardrobe_passport for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own wardrobe passport" on public.wardrobe_passport;
create policy "Users can update own wardrobe passport"
  on public.wardrobe_passport for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own wardrobe passport" on public.wardrobe_passport;
create policy "Users can delete own wardrobe passport"
  on public.wardrobe_passport for delete
  using (auth.uid() = user_id);
