-- FITORA Prompt 13: Customer Experience, Support & Feedback System Migration
-- Safe additive migration: preserves all existing tables, triggers, RLS policies, and user data.
-- Run after 001 through 010 in your Supabase SQL Editor.

create extension if not exists pgcrypto;

-- 1. Safely extend fit_feedback (FIT Memory) & wardrobe_passport check constraints
alter table public.fit_feedback
  add column if not exists recommendation_id text,
  add column if not exists rating integer check (rating is null or (rating >= 1 and rating <= 5)),
  add column if not exists fit_issue_detail text not null default '';

do $$
declare
  c_name text;
begin
  for c_name in
    select conname
    from pg_constraint
    where conrelid = 'public.fit_feedback'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%feedback_type%'
  loop
    execute format('alter table public.fit_feedback drop constraint if exists %I', c_name);
  end loop;
end $$;

alter table public.fit_feedback
  add constraint fit_feedback_type_valid
  check (
    feedback_type in (
      'Too tight',
      'Too loose',
      'Perfect fit',
      'Too long',
      'Too short',
      'Comfortable',
      'Not comfortable',
      'Uncomfortable',
      'Other fit issue'
    )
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
    fit_outcome in (
      'Perfect fit',
      'Comfortable',
      'Too tight',
      'Too loose',
      'Too long',
      'Too short',
      'Not comfortable',
      'Uncomfortable',
      'Other fit issue'
    )
  );

-- Extend admin_audit_logs entity_type constraint safely if present
do $$
declare
  c_name text;
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'admin_audit_logs'
  ) then
    for c_name in
      select conname
      from pg_constraint
      where conrelid = 'public.admin_audit_logs'::regclass
        and contype = 'c'
        and pg_get_constraintdef(oid) ilike '%entity_type%'
    loop
      execute format('alter table public.admin_audit_logs drop constraint if exists %I', c_name);
    end loop;

    alter table public.admin_audit_logs
      add constraint admin_audit_logs_entity_type_valid
      check (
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
          'support_ticket',
          'customer_feedback',
          'feature_request',
          'bug_report',
          'support_announcement',
          'platform_settings'
        )
      );
  end if;
end $$;

-- 2. SUPPORT TICKETS
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_code text not null unique,
  user_id uuid not null references auth.users(id) on delete cascade,
  user_email text not null default '',
  subject text not null check (char_length(trim(subject)) >= 3 and char_length(subject) <= 180),
  category text not null check (
    category in (
      'Account & Login',
      'Measurement Profile',
      'Size Recommendation',
      'Brand & Size Chart',
      'Product & Shopping',
      'AI Stylist',
      'Wishlist & Saved Items',
      'Payment or Retailer Redirect',
      'Technical Issue',
      'Other'
    )
  ),
  description text not null check (char_length(trim(description)) >= 10 and char_length(description) <= 4000),
  priority text not null default 'Medium' check (priority in ('Low', 'Medium', 'High', 'Urgent')),
  status text not null default 'Open' check (
    status in ('Open', 'In Progress', 'Waiting for User', 'Resolved', 'Closed')
  ),
  assigned_to uuid references auth.users(id) on delete set null,
  assigned_email text not null default '',
  first_response_at timestamptz,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_support_tickets_user_created
  on public.support_tickets(user_id, created_at desc);
create index if not exists idx_support_tickets_status_priority
  on public.support_tickets(status, priority, created_at desc);

drop trigger if exists trg_support_tickets_updated_at on public.support_tickets;
create trigger trg_support_tickets_updated_at
  before update on public.support_tickets
  for each row execute function public.handle_updated_at();

-- 3. SUPPORT MESSAGES (Bidirectional User <-> Admin Support Thread)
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

-- 4. BUG REPORTS (Created before support_attachments due to FK)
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
create index if not exists idx_bug_reports_status_created
  on public.bug_reports(status, created_at desc);

drop trigger if exists trg_bug_reports_updated_at on public.bug_reports;
create trigger trg_bug_reports_updated_at
  before update on public.bug_reports
  for each row execute function public.handle_updated_at();

-- 5. SUPPORT ATTACHMENTS (Validated safe image uploads only; never SVG/HTML)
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

create index if not exists idx_support_attachments_ticket
  on public.support_attachments(ticket_id);
create index if not exists idx_support_attachments_bug
  on public.support_attachments(bug_report_id);

-- 6. CUSTOMER FEEDBACK & RATINGS
create table if not exists public.customer_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (
    category in (
      'Overall Experience',
      'Size Recommendation Accuracy',
      'AI Stylist Usefulness',
      'Product Discovery',
      'Shopping Experience',
      'Website Usability'
    )
  ),
  rating integer not null check (rating >= 1 and rating <= 5),
  written_feedback text not null check (char_length(trim(written_feedback)) >= 3 and char_length(written_feedback) <= 2500),
  suggestions text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_customer_feedback_user_created
  on public.customer_feedback(user_id, created_at desc);
create index if not exists idx_customer_feedback_category_created
  on public.customer_feedback(category, created_at desc);

-- 7. FEATURE REQUESTS & VOTES
create table if not exists public.feature_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 4 and char_length(title) <= 160),
  normalized_title text not null unique,
  problem_statement text not null check (char_length(trim(problem_statement)) >= 10 and char_length(problem_statement) <= 2500),
  category text not null check (
    category in (
      'Size & Fit Intelligence',
      'Brand & Size Charts',
      'AI Personal Stylist',
      'Smart Shopping & Deals',
      'Wardrobe & Collections',
      'Account & Accessibility',
      'Other'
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

create index if not exists idx_feature_request_votes_user
  on public.feature_request_votes(user_id, request_id);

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

-- 8. PERSISTED SUPPORT & FEATURE NOTIFICATIONS
create table if not exists public.support_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (
    category in (
      'support_ticket_update',
      'support_reply',
      'feedback_confirmation',
      'feature_request_update',
      'support_announcement'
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

-- ============================================================
-- ROW LEVEL SECURITY POLICIES
-- ============================================================

alter table public.support_tickets enable row level security;
alter table public.support_messages enable row level security;
alter table public.bug_reports enable row level security;
alter table public.support_attachments enable row level security;
alter table public.customer_feedback enable row level security;
alter table public.feature_requests enable row level security;
alter table public.feature_request_votes enable row level security;
alter table public.support_notifications enable row level security;

-- support_tickets: owner read/create; admin full governance
drop policy if exists "Users view own support tickets" on public.support_tickets;
create policy "Users view own support tickets"
  on public.support_tickets for select
  using (auth.uid() = user_id or public.is_fitora_admin(auth.uid()));

drop policy if exists "Users create own support tickets" on public.support_tickets;
create policy "Users create own support tickets"
  on public.support_tickets for insert
  with check (auth.uid() = user_id);

drop policy if exists "Admins manage support tickets" on public.support_tickets;
create policy "Admins manage support tickets"
  on public.support_tickets for update
  using (public.is_fitora_admin(auth.uid()))
  with check (public.is_fitora_admin(auth.uid()));

-- support_messages: ticket owner & admins can read; ticket owner (as user) or admin (as admin) can post
drop policy if exists "Ticket participants view messages" on public.support_messages;
create policy "Ticket participants view messages"
  on public.support_messages for select
  using (
    public.is_fitora_admin(auth.uid())
    or exists (
      select 1 from public.support_tickets st
      where st.id = ticket_id and st.user_id = auth.uid()
    )
  );

drop policy if exists "Ticket participants insert messages" on public.support_messages;
create policy "Ticket participants insert messages"
  on public.support_messages for insert
  with check (
    (
      sender_role = 'admin' and public.is_fitora_admin(auth.uid())
    )
    or (
      sender_role = 'user'
      and sender_id = auth.uid()
      and exists (
        select 1 from public.support_tickets st
        where st.id = ticket_id and st.user_id = auth.uid()
      )
    )
  );

-- bug_reports: owner read/create; admins read/update
drop policy if exists "Users view own bug reports" on public.bug_reports;
create policy "Users view own bug reports"
  on public.bug_reports for select
  using (auth.uid() = user_id or public.is_fitora_admin(auth.uid()));

drop policy if exists "Users create own bug reports" on public.bug_reports;
create policy "Users create own bug reports"
  on public.bug_reports for insert
  with check (auth.uid() = user_id);

drop policy if exists "Admins update bug reports" on public.bug_reports;
create policy "Admins update bug reports"
  on public.bug_reports for update
  using (public.is_fitora_admin(auth.uid()))
  with check (public.is_fitora_admin(auth.uid()));

-- support_attachments: owner & admins only
drop policy if exists "Users view own support attachments" on public.support_attachments;
create policy "Users view own support attachments"
  on public.support_attachments for select
  using (auth.uid() = user_id or public.is_fitora_admin(auth.uid()));

drop policy if exists "Users upload own support attachments" on public.support_attachments;
create policy "Users upload own support attachments"
  on public.support_attachments for insert
  with check (auth.uid() = user_id);

-- customer_feedback: owner read/create; admins read
drop policy if exists "Users view own customer feedback" on public.customer_feedback;
create policy "Users view own customer feedback"
  on public.customer_feedback for select
  using (auth.uid() = user_id or public.is_fitora_admin(auth.uid()));

drop policy if exists "Users submit own customer feedback" on public.customer_feedback;
create policy "Users submit own customer feedback"
  on public.customer_feedback for insert
  with check (auth.uid() = user_id);

-- feature_requests: authenticated read public/own; owner create; admins update/moderate
drop policy if exists "Authenticated view public or own feature requests" on public.feature_requests;
create policy "Authenticated view public or own feature requests"
  on public.feature_requests for select
  using (is_public = true or auth.uid() = user_id or public.is_fitora_admin(auth.uid()));

drop policy if exists "Users submit own feature requests" on public.feature_requests;
create policy "Users submit own feature requests"
  on public.feature_requests for insert
  with check (auth.uid() = user_id);

drop policy if exists "Admins update feature requests" on public.feature_requests;
create policy "Admins update feature requests"
  on public.feature_requests for update
  using (public.is_fitora_admin(auth.uid()))
  with check (public.is_fitora_admin(auth.uid()));

-- feature_request_votes: authenticated users view votes & toggle their own vote
drop policy if exists "Users view feature request votes" on public.feature_request_votes;
create policy "Users view feature request votes"
  on public.feature_request_votes for select
  using (auth.uid() = user_id or public.is_fitora_admin(auth.uid()));

drop policy if exists "Users cast own feature request vote" on public.feature_request_votes;
create policy "Users cast own feature request vote"
  on public.feature_request_votes for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users remove own feature request vote" on public.feature_request_votes;
create policy "Users remove own feature request vote"
  on public.feature_request_votes for delete
  using (auth.uid() = user_id);

-- support_notifications: owner read/update own; admins insert announcements
drop policy if exists "Users view own support notifications" on public.support_notifications;
create policy "Users view own support notifications"
  on public.support_notifications for select
  using (auth.uid() = user_id or public.is_fitora_admin(auth.uid()));

drop policy if exists "Users mark own support notifications read" on public.support_notifications;
create policy "Users mark own support notifications read"
  on public.support_notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users or admins create support notifications" on public.support_notifications;
create policy "Users or admins create support notifications"
  on public.support_notifications for insert
  with check (auth.uid() = user_id or public.is_fitora_admin(auth.uid()));
