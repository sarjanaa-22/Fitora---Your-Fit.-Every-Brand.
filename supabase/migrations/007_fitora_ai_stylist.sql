-- FITORA AI Personal Fashion Stylist Schema & Row-Level Security
-- Run after 001 through 006 in Supabase SQL Editor.

create extension if not exists pgcrypto;

-- 1. PERSONAL FASHION PROFILE (1 row per user)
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

-- 2. SAVED OUTFITS (My Stylebook)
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
create index if not exists idx_saved_outfits_occasion on public.saved_outfits(user_id, occasion);

drop trigger if exists trg_saved_outfits_updated_at on public.saved_outfits;
create trigger trg_saved_outfits_updated_at
  before update on public.saved_outfits
  for each row execute function public.handle_updated_at();

-- 3. OUTFIT ITEMS (Normalized garments inside saved_outfits)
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

-- 4. AI STYLING HISTORY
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

-- 5. STYLE FEEDBACK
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

-- ============================================================
-- ROW LEVEL SECURITY (STRICT USER ISOLATION)
-- ============================================================

alter table public.fashion_profiles enable row level security;
alter table public.saved_outfits enable row level security;
alter table public.outfit_items enable row level security;
alter table public.styling_history enable row level security;
alter table public.style_feedback enable row level security;

-- fashion_profiles policies
drop policy if exists "Users manage own fashion profile" on public.fashion_profiles;
create policy "Users manage own fashion profile"
  on public.fashion_profiles for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- saved_outfits policies
drop policy if exists "Users manage own saved outfits" on public.saved_outfits;
create policy "Users manage own saved outfits"
  on public.saved_outfits for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- outfit_items policies
drop policy if exists "Users manage own outfit items" on public.outfit_items;
create policy "Users manage own outfit items"
  on public.outfit_items for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- styling_history policies
drop policy if exists "Users manage own styling history" on public.styling_history;
create policy "Users manage own styling history"
  on public.styling_history for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- style_feedback policies
drop policy if exists "Users manage own style feedback" on public.style_feedback;
create policy "Users manage own style feedback"
  on public.style_feedback for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
