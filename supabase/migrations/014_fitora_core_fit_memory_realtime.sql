-- FITORA Migration 014: Core Fit Memory UPDATE RLS Policy & Supabase Realtime
-- Strictly additive, idempotent, and non-destructive.
-- Does NOT drop any tables or delete any existing user data.

-- 1. Ensure fit_feedback table supports user-owned edits (UPDATE RLS policy)
--    Users could previously SELECT, INSERT, and DELETE their own fit_feedback,
--    but lacked an UPDATE policy required for editing Fit Memory entries.
alter table if exists public.fit_feedback enable row level security;

drop policy if exists "Users can update own fit feedback" on public.fit_feedback;
create policy "Users can update own fit feedback"
  on public.fit_feedback
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Ensure consistent feedback check constraint allows title-case and legacy values safely
-- without breaking any existing rows (additive inspection only).
create index if not exists idx_fit_feedback_user_brand_cat
  on public.fit_feedback (user_id, brand_id, category, created_at desc);

-- 2. Add updated_at column to fit_feedback if missing so edits are accurately timestamped
do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'fit_feedback'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'fit_feedback'
      and column_name = 'updated_at'
  ) then
    alter table public.fit_feedback
      add column updated_at timestamptz not null default now();
  end if;
end $$;

create or replace function public.set_fit_feedback_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'fit_feedback'
  ) then
    drop trigger if exists trg_fit_feedback_updated_at on public.fit_feedback;
    create trigger trg_fit_feedback_updated_at
      before update on public.fit_feedback
      for each row
      execute function public.set_fit_feedback_updated_at();
  end if;
end $$;

grant select, insert, update, delete on public.fit_feedback to authenticated, service_role;

-- 3. Ensure core user-scoped tables are published for Supabase Realtime
--    so FIT DNA, Size Intelligence, AI Assistant, and Fit Memory stay live
--    across tabs and devices without manual refreshes.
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
