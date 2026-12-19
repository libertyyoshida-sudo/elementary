-- Phase 1: profiles and reviews. Run in order on an empty Neon branch (SQL Editor or psql).
-- Data API role: "authenticated" (signed-in). "anonymous" gets nothing.

create table if not exists profiles (
  user_id text primary key default (auth.user_id()),
  display_name text check (display_name is null or char_length(display_name) <= 40),
  -- one-time import of the per-unit best scores kept in the browser before login: {"m1-add": 90, ...}
  legacy_best jsonb check (legacy_best is null or pg_column_size(legacy_best) < 8000),
  legacy_imported_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One row per answered question. id is made by the browser, so a retry never creates a duplicate.
create table if not exists reviews (
  id uuid primary key,
  user_id text not null default (auth.user_id()),
  quiz_id uuid not null,
  unit_id text not null check (char_length(unit_id) <= 40),
  item_key text not null check (char_length(item_key) <= 200),
  correct boolean not null,
  answered_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists reviews_user_time on reviews (user_id, answered_at desc);

alter table profiles enable row level security;
alter table reviews enable row level security;

create policy own_profile on profiles for all to authenticated
  using (auth.user_id() = user_id) with check (auth.user_id() = user_id);
create policy own_reviews on reviews for all to authenticated
  using (auth.user_id() = user_id) with check (auth.user_id() = user_id);

grant usage on schema public to authenticated;
grant select, insert, update, delete on profiles, reviews to authenticated;
