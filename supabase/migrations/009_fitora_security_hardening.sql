-- FITORA Security, Privacy & RLS Hardening Migration
-- Safe additive migration: preserves all existing tables, triggers, policies, and user data.
-- Run after 001 through 008 in your Supabase SQL Editor.

-- 1. Lock search_path on shared helper functions (prevents mutable search_path advisor warnings)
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

-- 2. Allow authenticated users to delete their own profile row during self-service account deletion/data purge
drop policy if exists "Users can delete own profile" on public.user_profiles;
create policy "Users can delete own profile"
  on public.user_profiles for delete
  using (auth.uid() = id);

-- 3. Ensure explicit admin-only write policy exists on shopping_products for parity with other catalog tables
drop policy if exists "Admins manage shopping products" on public.shopping_products;
create policy "Admins manage shopping products"
  on public.shopping_products for all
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

-- 4. Supporting relational lookup indexes for foreign-key cascades & privacy export queries
create index if not exists idx_shopping_alerts_watchlist
  on public.shopping_alerts(watchlist_id);

create index if not exists idx_price_history_watchlist
  on public.price_history(watchlist_id);

create index if not exists idx_style_feedback_history
  on public.style_feedback(history_id);

create index if not exists idx_style_feedback_outfit
  on public.style_feedback(outfit_id);
