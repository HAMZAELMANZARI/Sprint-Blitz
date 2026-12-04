-- Onboarding, roles, join codes, plan drafts, task metadata, and tightened RLS.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums / profile onboarding state
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'onboarding_role') then
    create type public.onboarding_role as enum ('owner', 'member');
  end if;
  if not exists (select 1 from pg_type where typname = 'onboarding_status') then
    create type public.onboarding_status as enum ('pending', 'role_selected', 'completed');
  end if;
  if not exists (select 1 from pg_type where typname = 'task_priority') then
    create type public.task_priority as enum ('P0', 'P1', 'P2', 'P3');
  end if;
  if not exists (select 1 from pg_type where typname = 'task_source') then
    create type public.task_source as enum ('manual', 'upload', 'ai');
  end if;
  if not exists (select 1 from pg_type where typname = 'plan_draft_status') then
    create type public.plan_draft_status as enum ('draft', 'approved', 'discarded');
  end if;
end
$$;

alter table public.profiles
  add column if not exists onboarding_role public.onboarding_role,
  add column if not exists onboarding_status public.onboarding_status not null default 'pending';

update public.profiles
set onboarding_status = 'completed'
where onboarding_status = 'pending'
  and exists (
    select 1 from public.workspace_members wm
    where wm.user_id = profiles.id and wm.status = 'active'
  );

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, onboarding_status)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data ->> 'full_name', ''),
      nullif(new.raw_user_meta_data ->> 'name', ''),
      split_part(coalesce(new.email, 'member'), '@', 1)
    ),
    'pending'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Workspace onboarding / join code
-- ---------------------------------------------------------------------------
alter table public.workspaces
  add column if not exists setup_completed boolean not null default false,
  add column if not exists onboarding_completed_at timestamptz;

update public.workspaces set setup_completed = true where setup_completed = false;

create table if not exists public.workspace_join_codes (
  workspace_id uuid primary key references public.workspaces (id) on delete cascade,
  code_hash text not null,
  code_display text not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists workspace_join_codes_touch_updated_at on public.workspace_join_codes;
create trigger workspace_join_codes_touch_updated_at
  before update on public.workspace_join_codes
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Plan drafts / upload staging
-- ---------------------------------------------------------------------------
create table if not exists public.generated_plan_drafts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  created_by uuid references auth.users (id) on delete set null,
  source_type text not null check (source_type in ('upload', 'manual')),
  input_summary jsonb not null default '{}'::jsonb,
  draft jsonb not null,
  status public.plan_draft_status not null default 'draft',
  approved_at timestamptz,
  approved_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists generated_plan_drafts_workspace_status_idx
  on public.generated_plan_drafts (workspace_id, status, created_at desc);

drop trigger if exists generated_plan_drafts_touch_updated_at on public.generated_plan_drafts;
create trigger generated_plan_drafts_touch_updated_at
  before update on public.generated_plan_drafts
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Task metadata
-- ---------------------------------------------------------------------------
alter table public.tasks
  add column if not exists priority public.task_priority not null default 'P2',
  add column if not exists due_date date,
  add column if not exists source public.task_source not null default 'manual';

-- ---------------------------------------------------------------------------
-- Join attempt rate limiting
-- ---------------------------------------------------------------------------
create table if not exists public.join_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  ip_hash text,
  workspace_hint text,
  success boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists join_attempts_user_created_idx
  on public.join_attempts (user_id, created_at desc);
create index if not exists join_attempts_ip_created_idx
  on public.join_attempts (ip_hash, created_at desc);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.is_workspace_owner(p_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_workspace_role(p_workspace, array['owner']::public.membership_role[]);
$$;

create or replace function public.is_workspace_owner_or_admin(p_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.has_workspace_role(p_workspace, array['owner','admin']::public.membership_role[]);
$$;

create or replace function public.is_assigned_task(p_task uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.tasks t
    join public.workspace_members m on m.id = t.assignee_member_id
    where t.id = p_task
      and m.user_id = auth.uid()
      and m.status = 'active'
  );
$$;

-- ---------------------------------------------------------------------------
-- Join code RPCs
-- ---------------------------------------------------------------------------
create or replace function public.generate_workspace_join_code(p_workspace uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
  v_hash text;
begin
  if auth.uid() is null or not public.is_workspace_owner_or_admin(p_workspace) then
    raise exception 'not authorized';
  end if;

  v_code := upper(substr(replace(replace(encode(gen_random_bytes(8), 'base32'), '=', ''), 'O', '0'), 1, 8));
  v_hash := extensions.crypt(v_code, extensions.gen_salt('bf'));

  insert into public.workspace_join_codes (workspace_id, code_hash, code_display, created_by)
  values (p_workspace, v_hash, v_code, auth.uid())
  on conflict (workspace_id) do update
    set code_hash = excluded.code_hash,
        code_display = excluded.code_display,
        created_by = excluded.created_by,
        updated_at = now();

  return v_code;
end;
$$;

create or replace function public.rotate_workspace_join_code(p_workspace uuid)
returns text
language sql
security definer
set search_path = public
as $$
  select public.generate_workspace_join_code(p_workspace);
$$;

create or replace function public.get_workspace_join_code(p_workspace uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
begin
  if auth.uid() is null or not public.is_workspace_owner_or_admin(p_workspace) then
    raise exception 'not authorized';
  end if;
  select code_display into v_code from public.workspace_join_codes where workspace_id = p_workspace;
  return v_code;
end;
$$;

-- ---------------------------------------------------------------------------
-- Onboarding RPCs
-- ---------------------------------------------------------------------------
create or replace function public.set_onboarding_role(p_role public.onboarding_role)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'authentication required';
  end if;

  insert into public.profiles (id, display_name, onboarding_role, onboarding_status)
  values (v_uid, coalesce((select split_part(email,'@',1) from auth.users where id=v_uid), 'User'), p_role, 'role_selected')
  on conflict (id) do update
    set onboarding_role = excluded.onboarding_role,
        onboarding_status = case
          when public.profiles.onboarding_status = 'completed' then 'completed'
          else 'role_selected'
        end,
        updated_at = now();
end;
$$;

create or replace function public.create_workspace_for_owner(p_name text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := nullif(trim(p_name), '');
  v_slug text;
  v_workspace uuid;
  v_code text;
  v_display text;
  v_initials text;
begin
  if v_uid is null then raise exception 'authentication required'; end if;
  if v_name is null then raise exception 'workspace name is required'; end if;

  select coalesce(nullif(display_name,''), split_part(coalesce((select email from auth.users where id=v_uid), 'owner'), '@', 1)),
         nullif(initials,'')
    into v_display, v_initials
  from public.profiles where id = v_uid;

  v_display := coalesce(v_display, 'Owner');
  v_initials := coalesce(v_initials, upper(left(regexp_replace(v_display, '[^A-Za-z0-9]', '', 'g'), 2)));
  if v_initials = '' then v_initials := 'OW'; end if;

  v_slug := lower(regexp_replace(v_name, '[^a-zA-Z0-9]+', '-', 'g'));
  v_slug := regexp_replace(v_slug, '(^-|-$)', '', 'g');
  if v_slug = '' then v_slug := 'workspace'; end if;
  v_slug := v_slug || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);

  insert into public.workspaces (name, slug, created_by, setup_completed)
  values (v_name, v_slug, v_uid, false)
  returning id into v_workspace;

  insert into public.workspace_members (workspace_id, user_id, display_name, initials, access_role, status)
  values (v_workspace, v_uid, v_display, v_initials, 'owner', 'active')
  on conflict (workspace_id, user_id) where user_id is not null do nothing;

  v_code := public.generate_workspace_join_code(v_workspace);

  update public.profiles
  set onboarding_role = 'owner', onboarding_status = 'role_selected', updated_at = now()
  where id = v_uid;

  return jsonb_build_object('workspace_id', v_workspace, 'join_code', v_code, 'slug', v_slug);
end;
$$;

-- Join workspace by team name + ID/code. Uses admin/service in API ideally, but provide guarded RPC.
create or replace function public.join_workspace_with_code(p_workspace_name text, p_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := nullif(trim(p_workspace_name), '');
  v_code text := upper(nullif(trim(p_code), ''));
  v_workspace uuid;
  v_hash text;
  v_recent_attempts int;
  v_display text;
  v_initials text;
begin
  if v_uid is null then raise exception 'authentication required'; end if;
  if v_name is null or v_code is null then raise exception 'workspace name and ID are required'; end if;

  select count(*) into v_recent_attempts
  from public.join_attempts
  where user_id = v_uid and created_at > now() - interval '10 minutes';
  if v_recent_attempts >= 10 then
    raise exception 'too many join attempts; try again later';
  end if;

  select w.id, jc.code_hash into v_workspace, v_hash
  from public.workspaces w
  join public.workspace_join_codes jc on jc.workspace_id = w.id
  where lower(w.name) = lower(v_name)
  limit 1;

  if v_workspace is null or v_hash is null or extensions.crypt(v_code, v_hash) <> v_hash then
    insert into public.join_attempts (user_id, workspace_hint, success) values (v_uid, left(v_name, 120), false);
    raise exception 'invalid workspace name or ID';
  end if;

  if exists (
    select 1 from public.workspace_members wm
    where wm.user_id = v_uid and wm.status = 'active' and wm.workspace_id <> v_workspace
  ) then
    insert into public.join_attempts (user_id, workspace_hint, success) values (v_uid, left(v_name, 120), false);
    raise exception 'user already belongs to a workspace';
  end if;

  select coalesce(nullif(display_name,''), split_part(coalesce((select email from auth.users where id=v_uid), 'member'), '@', 1)),
         nullif(initials,'')
    into v_display, v_initials
  from public.profiles where id = v_uid;
  v_display := coalesce(v_display, 'Member');
  v_initials := coalesce(v_initials, upper(left(regexp_replace(v_display, '[^A-Za-z0-9]', '', 'g'), 2)));
  if v_initials = '' then v_initials := 'MB'; end if;

  insert into public.workspace_members (workspace_id, user_id, display_name, initials, access_role, status)
  values (v_workspace, v_uid, v_display, v_initials, 'member', 'active')
  on conflict (workspace_id, user_id) where user_id is not null do update
    set status = 'active', access_role = excluded.access_role, updated_at = now();

  update public.profiles
  set onboarding_role = 'member', onboarding_status = 'completed', updated_at = now()
  where id = v_uid;

  insert into public.join_attempts (user_id, workspace_hint, success) values (v_uid, left(v_name, 120), true);
  return v_workspace;
end;
$$;

create or replace function public.complete_owner_onboarding(p_workspace uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_workspace_owner_or_admin(p_workspace) then
    raise exception 'not authorized';
  end if;
  update public.workspaces
  set setup_completed = true, onboarding_completed_at = coalesce(onboarding_completed_at, now()), updated_at = now()
  where id = p_workspace;
  update public.profiles set onboarding_status = 'completed', updated_at = now() where id = auth.uid();
end;
$$;

-- ---------------------------------------------------------------------------
-- Tighten RLS
-- ---------------------------------------------------------------------------

-- profiles: allow insert own (for upsert edge cases) and keep select/update own
drop policy if exists profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert to authenticated
  with check (id = auth.uid());

-- workspaces: members can select, only owner/admin update; delete owner only (existing)
drop policy if exists workspaces_update_admin on public.workspaces;
create policy workspaces_update_admin on public.workspaces
  for update to authenticated
  using (public.is_workspace_owner_or_admin(id))
  with check (public.is_workspace_owner_or_admin(id));

-- workspace_join_codes: owner/admin only
alter table public.workspace_join_codes enable row level security;
drop policy if exists workspace_join_codes_select_admin on public.workspace_join_codes;
create policy workspace_join_codes_select_admin on public.workspace_join_codes
  for select to authenticated
  using (public.is_workspace_owner_or_admin(workspace_id));
drop policy if exists workspace_join_codes_write_admin on public.workspace_join_codes;
create policy workspace_join_codes_write_admin on public.workspace_join_codes
  for all to authenticated
  using (public.is_workspace_owner_or_admin(workspace_id))
  with check (public.is_workspace_owner_or_admin(workspace_id));

-- generated_plan_drafts: owner/admin only
alter table public.generated_plan_drafts enable row level security;
drop policy if exists plan_drafts_select_admin on public.generated_plan_drafts;
create policy plan_drafts_select_admin on public.generated_plan_drafts
  for select to authenticated
  using (public.is_workspace_owner_or_admin(workspace_id));
drop policy if exists plan_drafts_insert_admin on public.generated_plan_drafts;
create policy plan_drafts_insert_admin on public.generated_plan_drafts
  for insert to authenticated
  with check (public.is_workspace_owner_or_admin(workspace_id));
drop policy if exists plan_drafts_update_admin on public.generated_plan_drafts;
create policy plan_drafts_update_admin on public.generated_plan_drafts
  for update to authenticated
  using (public.is_workspace_owner_or_admin(workspace_id))
  with check (public.is_workspace_owner_or_admin(workspace_id));
drop policy if exists plan_drafts_delete_admin on public.generated_plan_drafts;
create policy plan_drafts_delete_admin on public.generated_plan_drafts
  for delete to authenticated
  using (public.is_workspace_owner_or_admin(workspace_id));

-- join_attempts: no direct client access
alter table public.join_attempts enable row level security;

-- workspace_members: members can read; only owner/admin manage; allow self insert via join RPC (security definer) only
drop policy if exists workspace_members_insert_admin on public.workspace_members;
create policy workspace_members_insert_admin on public.workspace_members
  for insert to authenticated
  with check (public.is_workspace_owner_or_admin(workspace_id));

drop policy if exists workspace_members_update_admin on public.workspace_members;
create policy workspace_members_update_admin on public.workspace_members
  for update to authenticated
  using (public.is_workspace_owner_or_admin(workspace_id))
  with check (public.is_workspace_owner_or_admin(workspace_id));

drop policy if exists workspace_members_delete_admin on public.workspace_members;
create policy workspace_members_delete_admin on public.workspace_members
  for delete to authenticated
  using (public.is_workspace_owner_or_admin(workspace_id));

-- sprints: owner/admin write
drop policy if exists sprints_insert_writer on public.sprints;
drop policy if exists sprints_update_writer on public.sprints;
drop policy if exists sprints_delete_writer on public.sprints;
drop policy if exists sprints_insert_admin on public.sprints;
drop policy if exists sprints_update_admin on public.sprints;
drop policy if exists sprints_delete_admin on public.sprints;
create policy sprints_insert_admin on public.sprints
  for insert to authenticated
  with check (public.is_workspace_owner_or_admin(workspace_id));
create policy sprints_update_admin on public.sprints
  for update to authenticated
  using (public.is_workspace_owner_or_admin(workspace_id))
  with check (public.is_workspace_owner_or_admin(workspace_id));
create policy sprints_delete_admin on public.sprints
  for delete to authenticated
  using (public.is_workspace_owner_or_admin(workspace_id));

-- tasks: owner/admin full write; members can update only assigned tasks
drop policy if exists tasks_insert_writer on public.tasks;
drop policy if exists tasks_update_writer on public.tasks;
drop policy if exists tasks_delete_writer on public.tasks;
drop policy if exists tasks_insert_admin on public.tasks;
drop policy if exists tasks_update_admin on public.tasks;
drop policy if exists tasks_update_assigned_member on public.tasks;
drop policy if exists tasks_delete_admin on public.tasks;
create policy tasks_insert_admin on public.tasks
  for insert to authenticated
  with check (public.is_workspace_owner_or_admin(workspace_id));
create policy tasks_update_admin on public.tasks
  for update to authenticated
  using (public.is_workspace_owner_or_admin(workspace_id))
  with check (public.is_workspace_owner_or_admin(workspace_id));
create policy tasks_update_assigned_member on public.tasks
  for update to authenticated
  using (
    public.has_workspace_role(workspace_id, array['member']::public.membership_role[])
    and assignee_member_id = public.current_member_id(workspace_id)
  )
  with check (
    public.has_workspace_role(workspace_id, array['member']::public.membership_role[])
    and assignee_member_id = public.current_member_id(workspace_id)
  );
create policy tasks_delete_admin on public.tasks
  for delete to authenticated
  using (public.is_workspace_owner_or_admin(workspace_id));

-- Enforce member task updates: only status may change, and only to done (completion)
create or replace function public.enforce_member_task_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_role public.membership_role;
begin
  if v_uid is null then
    return new;
  end if;

  select m.access_role into v_role
  from public.workspace_members m
  where m.workspace_id = new.workspace_id and m.user_id = v_uid and m.status = 'active'
  limit 1;

  if v_role in ('owner', 'admin') then
    return new;
  end if;

  if v_role = 'member' then
    if old.assignee_member_id is distinct from public.current_member_id(new.workspace_id)
       or new.assignee_member_id is distinct from old.assignee_member_id then
      raise exception 'members can only update tasks assigned to them';
    end if;
    if new.status is distinct from 'done' then
      raise exception 'members can only mark assigned tasks as done';
    end if;
    if new.workspace_id is distinct from old.workspace_id
      or new.sprint_id is distinct from old.sprint_id
      or new.task_key is distinct from old.task_key
      or new.title is distinct from old.title
      or new.description is distinct from old.description
      or new.signal is distinct from old.signal
      or new.estimate_pts is distinct from old.estimate_pts
      or new.position is distinct from old.position
      or new.priority is distinct from old.priority
      or new.due_date is distinct from old.due_date
      or new.source is distinct from old.source
      or new.archived_at is distinct from old.archived_at
      or new.created_by is distinct from old.created_by
      or new.created_at is distinct from old.created_at
    then
      raise exception 'members can only change task status to done';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists tasks_enforce_member_update on public.tasks;
create trigger tasks_enforce_member_update
  before update on public.tasks
  for each row execute function public.enforce_member_task_update();

-- checklist/comments/attachments: owner/admin write, members read-only
drop policy if exists checklist_insert_writer on public.task_checklist_items;
drop policy if exists checklist_update_writer on public.task_checklist_items;
drop policy if exists checklist_delete_writer on public.task_checklist_items;
drop policy if exists checklist_insert_admin on public.task_checklist_items;
drop policy if exists checklist_update_admin on public.task_checklist_items;
drop policy if exists checklist_delete_admin on public.task_checklist_items;
create policy checklist_insert_admin on public.task_checklist_items
  for insert to authenticated with check (public.is_workspace_owner_or_admin(workspace_id));
create policy checklist_update_admin on public.task_checklist_items
  for update to authenticated using (public.is_workspace_owner_or_admin(workspace_id)) with check (public.is_workspace_owner_or_admin(workspace_id));
create policy checklist_delete_admin on public.task_checklist_items
  for delete to authenticated using (public.is_workspace_owner_or_admin(workspace_id));

drop policy if exists comments_insert_writer on public.task_comments;
drop policy if exists comments_update_author on public.task_comments;
drop policy if exists comments_delete_author on public.task_comments;
drop policy if exists comments_insert_admin on public.task_comments;
drop policy if exists comments_update_admin on public.task_comments;
drop policy if exists comments_delete_admin on public.task_comments;
create policy comments_insert_admin on public.task_comments
  for insert to authenticated with check (public.is_workspace_owner_or_admin(workspace_id));
create policy comments_update_admin on public.task_comments
  for update to authenticated using (public.is_workspace_owner_or_admin(workspace_id)) with check (public.is_workspace_owner_or_admin(workspace_id));
create policy comments_delete_admin on public.task_comments
  for delete to authenticated using (public.is_workspace_owner_or_admin(workspace_id));

drop policy if exists attachments_insert_writer on public.task_attachments;
drop policy if exists attachments_delete_writer on public.task_attachments;
drop policy if exists attachments_insert_admin on public.task_attachments;
drop policy if exists attachments_delete_admin on public.task_attachments;
create policy attachments_insert_admin on public.task_attachments
  for insert to authenticated with check (public.is_workspace_owner_or_admin(workspace_id));
create policy attachments_delete_admin on public.task_attachments
  for delete to authenticated using (public.is_workspace_owner_or_admin(workspace_id));

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
grant select, insert, update, delete on public.workspace_join_codes to authenticated, service_role;
grant select, insert, update, delete on public.generated_plan_drafts to authenticated, service_role;
grant select, insert on public.join_attempts to authenticated, service_role;

grant execute on function public.is_workspace_owner(uuid) to authenticated;
grant execute on function public.is_workspace_owner_or_admin(uuid) to authenticated;
grant execute on function public.is_assigned_task(uuid) to authenticated;
grant execute on function public.generate_workspace_join_code(uuid) to authenticated;
grant execute on function public.rotate_workspace_join_code(uuid) to authenticated;
grant execute on function public.get_workspace_join_code(uuid) to authenticated;
grant execute on function public.set_onboarding_role(public.onboarding_role) to authenticated;
grant execute on function public.create_workspace_for_owner(text) to authenticated;
grant execute on function public.join_workspace_with_code(text, text) to authenticated;
grant execute on function public.complete_owner_onboarding(uuid) to authenticated;
