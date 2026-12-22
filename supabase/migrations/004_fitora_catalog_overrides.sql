-- FITORA Phase 4: Persistent Admin Catalog Overrides & RLS Verification Helpers
-- Safe additive migration: preserves all existing tables and user data.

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

create index if not exists idx_catalog_overrides_type
  on public.catalog_overrides(entity_type);

drop trigger if exists trg_catalog_overrides_updated_at on public.catalog_overrides;
create trigger trg_catalog_overrides_updated_at
  before update on public.catalog_overrides
  for each row execute function public.handle_updated_at();

alter table public.catalog_overrides enable row level security;

drop policy if exists "Public read access to catalog overrides" on public.catalog_overrides;
create policy "Public read access to catalog overrides"
  on public.catalog_overrides for select
  using (true);

drop policy if exists "Admins can insert catalog overrides" on public.catalog_overrides;
create policy "Admins can insert catalog overrides"
  on public.catalog_overrides for insert
  with check (
    exists (
      select 1 from public.user_profiles
      where id = auth.uid() and role = 'admin'
    )
  );

drop policy if exists "Admins can update catalog overrides" on public.catalog_overrides;
create policy "Admins can update catalog overrides"
  on public.catalog_overrides for update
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

drop policy if exists "Admins can delete catalog overrides" on public.catalog_overrides;
create policy "Admins can delete catalog overrides"
  on public.catalog_overrides for delete
  using (
    exists (
      select 1 from public.user_profiles
      where id = auth.uid() and role = 'admin'
    )
  );
