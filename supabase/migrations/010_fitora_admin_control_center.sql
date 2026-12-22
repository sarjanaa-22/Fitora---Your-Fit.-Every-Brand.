-- FITORA Prompt 12: Admin Control Center & Business Intelligence Migration
-- Safe additive migration: preserves all existing tables, triggers, RLS policies, and user data.
-- Run after 001 through 009 in your Supabase SQL Editor.

create extension if not exists pgcrypto;

-- 1. Safely extend user_profiles with account status & last activity tracking
alter table public.user_profiles
  add column if not exists account_status text not null default 'active'
  check (account_status in ('active', 'suspended', 'deactivated'));

alter table public.user_profiles
  add column if not exists last_active_at timestamptz not null default now();

create index if not exists idx_user_profiles_role_status
  on public.user_profiles(role, account_status);

-- 2. ADMIN ROLES (Database-backed RBAC — cannot be self-granted from frontend)
create table if not exists public.admin_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  role_name text not null default 'super_admin' check (role_name in ('super_admin', 'catalog_admin', 'support_admin')),
  is_active boolean not null default true,
  granted_by uuid references auth.users(id) on delete set null,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_admin_roles_user_active
  on public.admin_roles(user_id, is_active);

drop trigger if exists trg_admin_roles_updated_at on public.admin_roles;
create trigger trg_admin_roles_updated_at
  before update on public.admin_roles
  for each row execute function public.handle_updated_at();

-- Helper function for non-recursive admin RLS checks
create or replace function public.is_fitora_admin(check_uid uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_roles ar
    where ar.user_id = check_uid
      and ar.is_active = true
  )
  or exists (
    select 1
    from public.user_profiles up
    where up.id = check_uid
      and up.role = 'admin'
      and up.account_status = 'active'
  );
$$;

-- Seed admin_roles from any existing user_profiles with role = 'admin'
insert into public.admin_roles (user_id, role_name, is_active, notes)
select id, 'super_admin', true, 'Seeded from existing user_profiles admin role'
from public.user_profiles
where role = 'admin'
on conflict (user_id) do nothing;

-- Harden user_profiles update policy so users cannot alter role or account_status
drop policy if exists "Users can update own profile" on public.user_profiles;
create policy "Users can update own profile"
  on public.user_profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select role from public.user_profiles where id = auth.uid())
    and account_status = (select account_status from public.user_profiles where id = auth.uid())
  );

drop policy if exists "Admins can view all user profiles" on public.user_profiles;
create policy "Admins can view all user profiles"
  on public.user_profiles for select
  using (public.is_fitora_admin(auth.uid()));

drop policy if exists "Admins can update user account statuses" on public.user_profiles;
create policy "Admins can update user account statuses"
  on public.user_profiles for update
  using (public.is_fitora_admin(auth.uid()))
  with check (public.is_fitora_admin(auth.uid()));

-- 3. ADMIN AUDIT LOGS (PII-minimal governance trail; never logs secrets/measurements)
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid references auth.users(id) on delete set null,
  admin_email text not null default '',
  action text not null check (char_length(trim(action)) >= 2 and char_length(action) <= 120),
  entity_type text not null check (
    entity_type in (
      'auth_access',
      'user_account',
      'admin_role',
      'brand',
      'platform',
      'brand_platform',
      'category',
      'product',
      'size_chart',
      'integration',
      'support_request',
      'platform_settings'
    )
  ),
  entity_id text not null default '',
  summary text not null default '',
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_logs_created
  on public.admin_audit_logs(created_at desc);
create index if not exists idx_admin_audit_logs_entity
  on public.admin_audit_logs(entity_type, created_at desc);

-- 4. INTEGRATION HEALTH CHECKS
create table if not exists public.integration_health_checks (
  id text primary key,
  service_name text not null,
  provider_type text not null,
  status text not null check (status in ('Connected', 'Not Configured', 'Error')),
  last_successful_check timestamptz,
  last_error text,
  missing_config jsonb not null default '[]'::jsonb,
  limitations text not null default '',
  checked_by uuid references auth.users(id) on delete set null,
  checked_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_integration_health_checks_updated_at on public.integration_health_checks;
create trigger trg_integration_health_checks_updated_at
  before update on public.integration_health_checks
  for each row execute function public.handle_updated_at();

-- 5. SUPPORT REQUESTS (Users submit inquiries; admins triage safely)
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

create index if not exists idx_support_requests_status_created
  on public.support_requests(status, created_at desc);
create index if not exists idx_support_requests_user_id
  on public.support_requests(user_id, created_at desc);

drop trigger if exists trg_support_requests_updated_at on public.support_requests;
create trigger trg_support_requests_updated_at
  before update on public.support_requests
  for each row execute function public.handle_updated_at();

-- 6. PLATFORM SETTINGS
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
    "supportContactNote": "Submit support inquiries from Account Settings or Contact page.",
    "showExternalSearchGuides": true
  }'::jsonb,
  'Global FITORA non-secret platform behaviour settings'
)
on conflict (key) do nothing;

-- ============================================================
-- ROW LEVEL SECURITY FOR ADMIN CONTROL CENTER TABLES
-- ============================================================

alter table public.admin_roles enable row level security;
alter table public.admin_audit_logs enable row level security;
alter table public.integration_health_checks enable row level security;
alter table public.support_requests enable row level security;
alter table public.platform_settings enable row level security;

-- admin_roles: user can check own active role; only active admins can manage
drop policy if exists "Users can view own admin role" on public.admin_roles;
create policy "Users can view own admin role"
  on public.admin_roles for select
  using (auth.uid() = user_id or public.is_fitora_admin(auth.uid()));

drop policy if exists "Admins manage admin roles" on public.admin_roles;
create policy "Admins manage admin roles"
  on public.admin_roles for all
  using (public.is_fitora_admin(auth.uid()))
  with check (public.is_fitora_admin(auth.uid()));

-- admin_audit_logs: strictly admin-only read/insert (append-only governance log)
drop policy if exists "Admins view audit logs" on public.admin_audit_logs;
create policy "Admins view audit logs"
  on public.admin_audit_logs for select
  using (public.is_fitora_admin(auth.uid()));

drop policy if exists "Admins insert audit logs" on public.admin_audit_logs;
create policy "Admins insert audit logs"
  on public.admin_audit_logs for insert
  with check (public.is_fitora_admin(auth.uid()));

-- integration_health_checks: strictly admin-only
drop policy if exists "Admins manage integration health checks" on public.integration_health_checks;
create policy "Admins manage integration health checks"
  on public.integration_health_checks for all
  using (public.is_fitora_admin(auth.uid()))
  with check (public.is_fitora_admin(auth.uid()));

-- support_requests: users create & read their own; admins read & update all
drop policy if exists "Users view own support requests" on public.support_requests;
create policy "Users view own support requests"
  on public.support_requests for select
  using (auth.uid() = user_id or public.is_fitora_admin(auth.uid()));

drop policy if exists "Users create own support requests" on public.support_requests;
create policy "Users create own support requests"
  on public.support_requests for insert
  with check (auth.uid() = user_id);

drop policy if exists "Admins update support requests" on public.support_requests;
create policy "Admins update support requests"
  on public.support_requests for update
  using (public.is_fitora_admin(auth.uid()))
  with check (public.is_fitora_admin(auth.uid()));

-- platform_settings: non-secret settings readable publicly; writable strictly by admins
drop policy if exists "Public read platform settings" on public.platform_settings;
create policy "Public read platform settings"
  on public.platform_settings for select
  using (true);

drop policy if exists "Admins manage platform settings" on public.platform_settings;
create policy "Admins manage platform settings"
  on public.platform_settings for all
  using (public.is_fitora_admin(auth.uid()))
  with check (public.is_fitora_admin(auth.uid()));
