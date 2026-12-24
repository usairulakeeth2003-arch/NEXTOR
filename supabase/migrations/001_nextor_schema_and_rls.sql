-- =============================================================================
-- NEXTOR Supabase (PostgreSQL) Schema, Access Controls & Row Level Security
-- Run this migration in your Supabase Project -> SQL Editor.
-- =============================================================================

-- 1. Helper function to check administrator privileges safely
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  )
  or coalesce(
    (select (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'),
    false
  );
$$;

-- 2. Profiles Table (1-to-1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 80),
  email text not null check (char_length(email) between 3 and 120),
  location text not null default 'Remote' check (char_length(location) between 1 and 80),
  current_role text not null default 'Frontend Developer' check (char_length(current_role) between 2 and 80),
  target_role text not null default 'Full-Stack TypeScript Engineer' check (char_length(target_role) between 2 and 80),
  years_experience integer not null default 2 check (years_experience between 0 and 40),
  bio text not null default '' check (char_length(bio) <= 600),
  role text not null default 'user' check (role in ('user', 'admin')),
  status text not null default 'active' check (status in ('active', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists status text not null default 'active' check (status in ('active', 'suspended'));

-- 3. User Skills Table
create table if not exists public.user_skills (
  user_id uuid not null references auth.users (id) on delete cascade,
  id text not null check (id ~ '^[a-zA-Z0-9_-]+$' and char_length(id) between 1 and 64),
  name text not null check (char_length(name) between 1 and 60),
  category text not null check (category in ('Frontend', 'Backend', 'Data & AI', 'Cloud & DevOps', 'Core CS')),
  level text not null check (level in ('Beginner', 'Intermediate', 'Advanced', 'Expert')),
  score integer not null check (score between 0 and 100),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- 4. Learning Pathway Progress Table
create table if not exists public.learning_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  module_id text not null check (module_id ~ '^[a-zA-Z0-9_-]+$' and char_length(module_id) between 1 and 64),
  completed boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, module_id)
);

-- 5. Saved Job Recommendations Table
create table if not exists public.saved_jobs (
  user_id uuid not null references auth.users (id) on delete cascade,
  job_id text not null check (job_id ~ '^[a-zA-Z0-9_-]+$' and char_length(job_id) between 1 and 64),
  saved boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (user_id, job_id)
);

-- 6. Role Benchmarks Reference Table (read by authenticated users, modified only by admins)
create table if not exists public.role_benchmarks (
  role_name text primary key,
  requirements jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- 7. System Settings Table (singleton config managed only by admins)
create table if not exists public.system_settings (
  id text primary key default 'default' check (id = 'default'),
  settings jsonb not null default '{}'::jsonb,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

-- 8. Immutable Audit Logs Table (append-only; readable only by admins)
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  actor_id uuid references auth.users (id) on delete set null,
  actor_email text not null check (char_length(actor_email) <= 120),
  actor_role text not null check (actor_role in ('admin', 'user', 'system')),
  category text not null check (category in ('auth', 'profile', 'learning', 'jobs', 'admin', 'security', 'backup')),
  action text not null check (char_length(action) between 2 and 80),
  target text not null default '' check (char_length(target) <= 160),
  severity text not null default 'info' check (severity in ('info', 'warning', 'critical')),
  status text not null default 'success' check (status in ('success', 'denied', 'error')),
  details text not null default '' check (char_length(details) <= 500),
  ip_address text not null default '' check (char_length(ip_address) <= 64)
);

-- =============================================================================
-- Database Access Controls: Least-Privilege Grants
-- =============================================================================
revoke all on table public.profiles from anon;
revoke all on table public.user_skills from anon;
revoke all on table public.learning_progress from anon;
revoke all on table public.saved_jobs from anon;
revoke all on table public.role_benchmarks from anon;
revoke all on table public.system_settings from anon;
revoke all on table public.audit_logs from anon;

grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.user_skills to authenticated;
grant select, insert, update, delete on table public.learning_progress to authenticated;
grant select, insert, update, delete on table public.saved_jobs to authenticated;
grant select, insert, update, delete on table public.role_benchmarks to authenticated;
grant select, insert, update on table public.system_settings to authenticated;
-- Append-only: no UPDATE or DELETE granted on audit_logs
grant select, insert on table public.audit_logs to authenticated;

-- =============================================================================
-- Enable & Force Row Level Security (RLS) on Every Table
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.profiles force row level security;

alter table public.user_skills enable row level security;
alter table public.user_skills force row level security;

alter table public.learning_progress enable row level security;
alter table public.learning_progress force row level security;

alter table public.saved_jobs enable row level security;
alter table public.saved_jobs force row level security;

alter table public.role_benchmarks enable row level security;
alter table public.role_benchmarks force row level security;

alter table public.system_settings enable row level security;
alter table public.system_settings force row level security;

alter table public.audit_logs enable row level security;
alter table public.audit_logs force row level security;

-- =============================================================================
-- RLS Policies: Profiles
-- =============================================================================
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id or public.is_admin());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id and role = 'user' and status = 'active');

drop policy if exists "profiles_update_own_without_role_escalation" on public.profiles;
create policy "profiles_update_own_without_role_escalation"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id or public.is_admin())
  with check (
    public.is_admin()
    or (
      (select auth.uid()) = id
      and role = (select p.role from public.profiles p where p.id = (select auth.uid()))
      and status = (select p.status from public.profiles p where p.id = (select auth.uid()))
    )
  );

drop policy if exists "profiles_delete_admin_only" on public.profiles;
create policy "profiles_delete_admin_only"
  on public.profiles
  for delete
  to authenticated
  using (public.is_admin());

-- =============================================================================
-- RLS Policies: User Skills (Strictly scoped to owner; admins may read)
-- =============================================================================
drop policy if exists "user_skills_select_own_or_admin" on public.user_skills;
create policy "user_skills_select_own_or_admin"
  on public.user_skills
  for select
  to authenticated
  using ((select auth.uid()) = user_id or public.is_admin());

drop policy if exists "user_skills_insert_own" on public.user_skills;
create policy "user_skills_insert_own"
  on public.user_skills
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_skills_update_own" on public.user_skills;
create policy "user_skills_update_own"
  on public.user_skills
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_skills_delete_own" on public.user_skills;
create policy "user_skills_delete_own"
  on public.user_skills
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- =============================================================================
-- RLS Policies: Learning Progress (Strictly scoped to owner; admins may read)
-- =============================================================================
drop policy if exists "learning_progress_select_own_or_admin" on public.learning_progress;
create policy "learning_progress_select_own_or_admin"
  on public.learning_progress
  for select
  to authenticated
  using ((select auth.uid()) = user_id or public.is_admin());

drop policy if exists "learning_progress_insert_own" on public.learning_progress;
create policy "learning_progress_insert_own"
  on public.learning_progress
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "learning_progress_update_own" on public.learning_progress;
create policy "learning_progress_update_own"
  on public.learning_progress
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "learning_progress_delete_own" on public.learning_progress;
create policy "learning_progress_delete_own"
  on public.learning_progress
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- =============================================================================
-- RLS Policies: Saved Jobs (Strictly scoped to owner; admins may read)
-- =============================================================================
drop policy if exists "saved_jobs_select_own_or_admin" on public.saved_jobs;
create policy "saved_jobs_select_own_or_admin"
  on public.saved_jobs
  for select
  to authenticated
  using ((select auth.uid()) = user_id or public.is_admin());

drop policy if exists "saved_jobs_insert_own" on public.saved_jobs;
create policy "saved_jobs_insert_own"
  on public.saved_jobs
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "saved_jobs_update_own" on public.saved_jobs;
create policy "saved_jobs_update_own"
  on public.saved_jobs
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "saved_jobs_delete_own" on public.saved_jobs;
create policy "saved_jobs_delete_own"
  on public.saved_jobs
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- =============================================================================
-- RLS Policies: Role Benchmarks (Read by authenticated; write by admins only)
-- =============================================================================
drop policy if exists "role_benchmarks_select_authenticated" on public.role_benchmarks;
create policy "role_benchmarks_select_authenticated"
  on public.role_benchmarks
  for select
  to authenticated
  using (true);

drop policy if exists "role_benchmarks_admin_write" on public.role_benchmarks;
create policy "role_benchmarks_admin_write"
  on public.role_benchmarks
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- =============================================================================
-- RLS Policies: System Settings (Admin only)
-- =============================================================================
drop policy if exists "system_settings_admin_only" on public.system_settings;
create policy "system_settings_admin_only"
  on public.system_settings
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- =============================================================================
-- RLS Policies: Audit Logs (Admin read; authenticated append own actor_id)
-- =============================================================================
drop policy if exists "audit_logs_admin_select" on public.audit_logs;
create policy "audit_logs_admin_select"
  on public.audit_logs
  for select
  to authenticated
  using (public.is_admin());

drop policy if exists "audit_logs_insert_own" on public.audit_logs;
create policy "audit_logs_insert_own"
  on public.audit_logs
  for insert
  to authenticated
  with check ((select auth.uid()) = actor_id or public.is_admin());

-- =============================================================================
-- Automatic User Provisioning Trigger on Signup
-- =============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, 'NEXTOR User'), '@', 1)
  );

  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    left(v_name, 80),
    coalesce(new.email, 'user@nextor.io'),
    'user'
  )
  on conflict (id) do nothing;

  insert into public.user_skills (user_id, id, name, category, level, score)
  values
    (new.id, 'sk_1', 'React.js', 'Frontend', 'Advanced', 84),
    (new.id, 'sk_2', 'TypeScript', 'Frontend', 'Intermediate', 74),
    (new.id, 'sk_3', 'Next.js', 'Backend', 'Intermediate', 66)
  on conflict (user_id, id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
