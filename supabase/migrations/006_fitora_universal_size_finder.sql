-- FITORA Universal Size Comparison Engine & Smart Size Finder Schema Migration
-- Safe additive migration: preserves all existing tables, profiles, measurements, and RLS policies.
-- Run this after 005_fitora_global_directory.sql in your Supabase SQL Editor.

create extension if not exists pgcrypto;

-- 1. Optional sleeve_length support on body_measurements and measurement_history
alter table public.body_measurements
  add column if not exists sleeve_length numeric(6,2)
  check (sleeve_length is null or (sleeve_length >= 30 and sleeve_length <= 105));

alter table public.measurement_history
  add column if not exists sleeve_length numeric(6,2)
  check (sleeve_length is null or (sleeve_length >= 30 and sleeve_length <= 105));

-- 2. Dedicated user-isolated size_comparison_history table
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
create policy "Users can view own size comparison history"
  on public.size_comparison_history for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own size comparison history" on public.size_comparison_history;
create policy "Users can insert own size comparison history"
  on public.size_comparison_history for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own size comparison history" on public.size_comparison_history;
create policy "Users can delete own size comparison history"
  on public.size_comparison_history for delete
  using (auth.uid() = user_id);
