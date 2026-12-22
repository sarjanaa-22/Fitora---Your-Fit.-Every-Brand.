-- =========================================================================
-- FITORA Migration 012: Measurement Intelligence & Verified Brand Sizing
-- Additive, non-destructive migration preserving all existing user records.
-- =========================================================================

-- 1. Extend body_measurements with category-specific Women's, Men's, and Footwear fields
alter table public.body_measurements
  add column if not exists measurement_category text default 'Womens'
    check (measurement_category in ('Womens', 'Mens', 'Footwear', 'General')),
  add column if not exists bust numeric check (bust is null or (bust >= 35 and bust <= 200)),
  add column if not exists underbust numeric check (underbust is null or (underbust >= 35 and underbust <= 180)),
  add column if not exists neck numeric check (neck is null or (neck >= 20 and neck <= 70)),
  add column if not exists arm_circumference numeric check (arm_circumference is null or (arm_circumference >= 14 and arm_circumference <= 80)),
  add column if not exists thigh numeric check (thigh is null or (thigh >= 25 and thigh <= 120)),
  add column if not exists foot_width numeric check (foot_width is null or (foot_width >= 5 and foot_width <= 20));

-- Drop & recreate bust/underbust/arm_circumference bounds if older tighter checks existed
do $$
declare
  c_name text;
begin
  for c_name in
    select conname
    from pg_constraint
    where conrelid = 'public.body_measurements'::regclass
      and contype = 'c'
      and (
        pg_get_constraintdef(oid) ilike '%bust%'
        or pg_get_constraintdef(oid) ilike '%arm_circumference%'
      )
  loop
    execute format('alter table public.body_measurements drop constraint if exists %I', c_name);
  end loop;
end $$;

alter table public.body_measurements
  add constraint body_measurements_bust_valid check (bust is null or (bust >= 35 and bust <= 200)),
  add constraint body_measurements_underbust_valid check (underbust is null or (underbust >= 35 and underbust <= 180)),
  add constraint body_measurements_arm_circ_valid check (arm_circumference is null or (arm_circumference >= 14 and arm_circumference <= 80));

-- Ensure existing rows stay consistent and one profile per user is cleanly enforced
do $$
begin
  if not exists (
    select 1 from pg_indexes
    where schemaname = 'public' and tablename = 'body_measurements' and indexname = 'idx_body_measurements_user_id_unique'
  ) then
    create unique index idx_body_measurements_user_id_unique on public.body_measurements(user_id);
  end if;
end $$;

-- Ensure complete owner-only RLS (SELECT, INSERT, UPDATE, DELETE) on body_measurements
alter table public.body_measurements enable row level security;

drop policy if exists "body_measurements_owner_select" on public.body_measurements;
create policy "body_measurements_owner_select" on public.body_measurements
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "body_measurements_owner_insert" on public.body_measurements;
create policy "body_measurements_owner_insert" on public.body_measurements
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "body_measurements_owner_update" on public.body_measurements;
create policy "body_measurements_owner_update" on public.body_measurements
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "body_measurements_owner_delete" on public.body_measurements;
create policy "body_measurements_owner_delete" on public.body_measurements
  for delete to authenticated
  using (auth.uid() = user_id);

-- 2. Extend measurement_history with matching detailed metrics
alter table public.measurement_history
  add column if not exists measurement_category text default 'Womens',
  add column if not exists bust numeric,
  add column if not exists underbust numeric,
  add column if not exists neck numeric,
  add column if not exists arm_circumference numeric,
  add column if not exists thigh numeric,
  add column if not exists foot_width numeric;

-- Ensure owner-only delete policy on measurement_history as well
drop policy if exists "measurement_history_owner_delete" on public.measurement_history;
create policy "measurement_history_owner_delete" on public.measurement_history
  for delete to authenticated
  using (auth.uid() = user_id);

-- 3. Extend brand_size_charts verification metadata cleanly (public read-only)
do $$
declare
  c_name text;
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'brand_size_charts'
  ) then
    for c_name in
      select conname
      from pg_constraint
      where conrelid = 'public.brand_size_charts'::regclass
        and contype = 'c'
        and pg_get_constraintdef(oid) ilike '%verification_status%'
    loop
      execute format('alter table public.brand_size_charts drop constraint if exists %I', c_name);
    end loop;

    alter table public.brand_size_charts
      add column if not exists verification_status text default 'Verified',
      add column if not exists last_verified_date date default current_date,
      add column if not exists country_sizing_system text default 'US / UK / EU / IN';

    alter table public.brand_size_charts
      add constraint brand_size_charts_verification_status_valid
      check (
        verification_status in (
          'Verified',
          'Partially Available',
          'Not Available',
          'Needs Verification',
          'Officially Verified',
          'Authorised Source',
          'Pending Verification',
          'Unavailable'
        )
      );
  end if;
end $$;

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on public.body_measurements to authenticated, service_role;
grant select, insert, delete on public.measurement_history to authenticated, service_role;

notify pgrst, 'reload schema';
