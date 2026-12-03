-- Sprint Blitz — initial schema (multi-tenant, Supabase Auth)
-- Safe to run on a fresh database. Depends on the Supabase `auth` schema.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'task_status') then
    create type public.task_status as enum ('backlog', 'todo', 'in_progress', 'review', 'done');
  end if;
  if not exists (select 1 from pg_type where typname = 'task_signal') then
    create type public.task_signal as enum ('none', 'urgent', 'bug', 'verified', 'ready');
  end if;
  if not exists (select 1 from pg_type where typname = 'sprint_status') then
    create type public.sprint_status as enum ('planned', 'active', 'completed', 'archived');
  end if;
  if not exists (select 1 from pg_type where typname = 'membership_role') then
    create type public.membership_role as enum ('owner', 'admin', 'member', 'viewer');
  end if;
  if not exists (select 1 from pg_type where typname = 'member_status') then
    create type public.member_status as enum ('active', 'invited', 'inactive');
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- Shared trigger: touch updated_at
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles (mirror of auth.users for display data)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  initials text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- workspaces (tenant root; replaces workspace-level WorkspaceSettings)
-- ---------------------------------------------------------------------------
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  default_capacity_pts integer not null default 40 check (default_capacity_pts >= 0),
  sprint_duration_weeks smallint not null default 2 check (sprint_duration_weeks in (1, 2, 3)),
  require_estimate_before_commit boolean not null default true,
  auto_archive_completed boolean not null default true,
  daily_standup_digest boolean not null default true,
  urgent_blocker_alerts boolean not null default true,
  mute_unassigned_backlog boolean not null default false,
  task_key_counter bigint not null default 100,
  archived_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- workspace_members (replaces TEAM_MEMBERS)
-- ---------------------------------------------------------------------------
create table if not exists public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  display_name text not null,
  initials text not null,
  job_title text,
  access_role public.membership_role not null default 'member',
  capacity_pts integer not null default 0 check (capacity_pts >= 0),
  avatar_url text,
  avatar_variant text not null default 'secondary',
  status public.member_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists workspace_members_workspace_user_uidx
  on public.workspace_members (workspace_id, user_id)
  where user_id is not null;
create index if not exists workspace_members_workspace_idx
  on public.workspace_members (workspace_id);

-- ---------------------------------------------------------------------------
-- sprints (replaces sprint-24 / sprint-25 / unscheduled enum)
-- ---------------------------------------------------------------------------
create table if not exists public.sprints (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null,
  sequence integer not null,
  goal text,
  status public.sprint_status not null default 'planned',
  starts_on date,
  ends_on date,
  capacity_pts integer check (capacity_pts is null or capacity_pts >= 0),
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, sequence)
);

create index if not exists sprints_workspace_status_idx
  on public.sprints (workspace_id, status);

-- ---------------------------------------------------------------------------
-- tasks (replaces scalar TaskItem fields)
-- ---------------------------------------------------------------------------
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  sprint_id uuid references public.sprints (id) on delete set null,
  task_key text not null,
  title text not null,
  description text not null default '',
  status public.task_status not null default 'backlog',
  signal public.task_signal not null default 'none',
  assignee_member_id uuid references public.workspace_members (id) on delete set null,
  estimate_pts integer check (estimate_pts is null or estimate_pts >= 0),
  position double precision not null default 0,
  created_by uuid references auth.users (id) on delete set null,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, task_key)
);

create index if not exists tasks_workspace_sprint_status_idx
  on public.tasks (workspace_id, sprint_id, status);
create index if not exists tasks_workspace_assignee_idx
  on public.tasks (workspace_id, assignee_member_id);
create index if not exists tasks_workspace_updated_idx
  on public.tasks (workspace_id, updated_at desc);

-- ---------------------------------------------------------------------------
-- task_checklist_items (replaces TaskItem.checklist[])
-- ---------------------------------------------------------------------------
create table if not exists public.task_checklist_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  task_id uuid not null references public.tasks (id) on delete cascade,
  text text not null,
  done boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists task_checklist_items_task_idx
  on public.task_checklist_items (task_id);

-- ---------------------------------------------------------------------------
-- task_comments (replaces TaskItem.comments[]; commentCount is derived)
-- ---------------------------------------------------------------------------
create table if not exists public.task_comments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  task_id uuid not null references public.tasks (id) on delete cascade,
  author_member_id uuid references public.workspace_members (id) on delete set null,
  body text not null,
  edited boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists task_comments_task_created_idx
  on public.task_comments (task_id, created_at);

-- ---------------------------------------------------------------------------
-- task_activity_log (audit trail)
-- ---------------------------------------------------------------------------
create table if not exists public.task_activity_log (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  task_id uuid references public.tasks (id) on delete cascade,
  actor_member_id uuid references public.workspace_members (id) on delete set null,
  action text not null,
  from_value jsonb,
  to_value jsonb,
  created_at timestamptz not null default now()
);

create index if not exists task_activity_log_workspace_created_idx
  on public.task_activity_log (workspace_id, created_at desc);

-- ---------------------------------------------------------------------------
-- task_attachments (optional; backed by private Storage bucket)
-- ---------------------------------------------------------------------------
create table if not exists public.task_attachments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  task_id uuid not null references public.tasks (id) on delete cascade,
  storage_path text not null,
  file_name text not null,
  mime_type text,
  size_bytes bigint check (size_bytes is null or size_bytes >= 0),
  uploaded_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists task_attachments_task_idx
  on public.task_attachments (task_id);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles', 'workspaces', 'workspace_members', 'sprints', 'tasks',
    'task_checklist_items', 'task_comments'
  ]
  loop
    execute format('drop trigger if exists %I on public.%I', tbl || '_touch_updated_at', tbl);
    execute format(
      'create trigger %I before update on public.%I for each row execute function public.touch_updated_at()',
      tbl || '_touch_updated_at', tbl
    );
  end loop;
end
$$;

-- ---------------------------------------------------------------------------
-- Child tables inherit workspace_id from their parent task
-- ---------------------------------------------------------------------------
create or replace function public.set_child_workspace()
returns trigger
language plpgsql
as $$
declare
  parent_workspace uuid;
begin
  select workspace_id into parent_workspace from public.tasks where id = new.task_id;
  if parent_workspace is null then
    raise exception 'task % does not exist', new.task_id;
  end if;
  new.workspace_id := parent_workspace;
  return new;
end;
$$;

drop trigger if exists task_checklist_items_set_workspace on public.task_checklist_items;
create trigger task_checklist_items_set_workspace
  before insert or update of task_id on public.task_checklist_items
  for each row execute function public.set_child_workspace();

drop trigger if exists task_comments_set_workspace on public.task_comments;
create trigger task_comments_set_workspace
  before insert or update of task_id on public.task_comments
  for each row execute function public.set_child_workspace();

-- ---------------------------------------------------------------------------
-- profiles bootstrap on new auth user
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      split_part(coalesce(new.email, 'member'), '@', 1)
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
