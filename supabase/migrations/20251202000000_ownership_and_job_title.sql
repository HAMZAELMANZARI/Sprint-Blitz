-- Ownership + job title separation.
--
-- Project Owner is derived ONLY from workspaces.owner_id (set when the project
-- is created or explicitly transferred by the current owner). Job title on a
-- membership is descriptive and never participates in permission checks.
-- The self-selected "I am the owner" onboarding role RPC is removed.

-- ---------------------------------------------------------------------------
-- Columns
-- ---------------------------------------------------------------------------
alter table public.workspaces
  add column if not exists owner_id uuid references auth.users (id) on delete set null,
  add column if not exists description text;

-- Backfill owner_id from an active owner/admin membership, else the creator.
update public.workspaces w
set owner_id = coalesce(
  (
    select m.user_id
    from public.workspace_members m
    where m.workspace_id = w.id
      and m.user_id is not null
      and m.status = 'active'
      and m.access_role in ('owner', 'admin')
    order by (m.access_role = 'owner') desc, m.created_at asc
    limit 1
  ),
  w.created_by
)
where w.owner_id is null;

create index if not exists workspaces_owner_idx on public.workspaces (owner_id);

-- ---------------------------------------------------------------------------
-- Permission helpers are now purely owner_id based.
-- ---------------------------------------------------------------------------
create or replace function public.is_workspace_owner(p_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.workspaces w
    where w.id = p_workspace
      and w.owner_id = auth.uid()
  );
$$;

-- Kept as an alias so existing policies keep working. There is no separate
-- "admin" tier: ownership is explicit and singular.
create or replace function public.is_workspace_owner_or_admin(p_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_workspace_owner(p_workspace);
$$;

-- ---------------------------------------------------------------------------
-- Remove the "select your own role" escalation surface.
-- ---------------------------------------------------------------------------
drop function if exists public.set_onboarding_role(public.onboarding_role);

-- ---------------------------------------------------------------------------
-- Create project: records owner_id from auth.uid() (never client supplied) and
-- accepts an optional description.
-- ---------------------------------------------------------------------------
drop function if exists public.create_workspace_for_owner(text);

create or replace function public.create_workspace_for_owner(
  p_name text,
  p_description text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := nullif(trim(p_name), '');
  v_description text := nullif(trim(p_description), '');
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

  insert into public.workspaces (name, slug, description, owner_id, created_by, setup_completed)
  values (v_name, v_slug, v_description, v_uid, v_uid, false)
  returning id into v_workspace;

  insert into public.sprints (workspace_id, name, sequence, status, capacity_pts)
  values
    (v_workspace, 'Sprint 24: Core Updates', 24, 'active', 40),
    (v_workspace, 'Sprint 25: Upcoming', 25, 'planned', 40)
  on conflict (workspace_id, sequence) do nothing;

  -- The owner membership is created server-side; access_role is informational,
  -- real ownership is workspaces.owner_id above.
  insert into public.workspace_members (workspace_id, user_id, display_name, initials, job_title, access_role, status)
  values (v_workspace, v_uid, v_display, v_initials, 'Project Owner', 'owner', 'active')
  on conflict (workspace_id, user_id) where user_id is not null do update
    set access_role = 'owner', status = 'active', updated_at = now();

  v_code := public.generate_workspace_join_code(v_workspace);

  update public.profiles
  set onboarding_role = 'owner', onboarding_status = 'role_selected', updated_at = now()
  where id = v_uid;

  return jsonb_build_object(
    'workspace_id', v_workspace,
    'join_code', v_code,
    'slug', v_slug,
    'name', v_name,
    'description', v_description
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Join team: job title is descriptive only; membership is always 'member'.
-- Any other client-supplied permission fields are ignored by the API layer and
-- cannot change access_role here.
-- ---------------------------------------------------------------------------
drop function if exists public.join_workspace_with_code(text, text);

create or replace function public.join_workspace_with_code(
  p_workspace_name text,
  p_code text,
  p_job_title text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := nullif(trim(p_workspace_name), '');
  v_code text := upper(nullif(trim(p_code), ''));
  v_job_title text := left(nullif(trim(p_job_title), ''), 80);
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

  -- access_role is hard-coded to 'member' regardless of job title / client input.
  insert into public.workspace_members (workspace_id, user_id, display_name, initials, job_title, access_role, status)
  values (v_workspace, v_uid, v_display, v_initials, v_job_title, 'member', 'active')
  on conflict (workspace_id, user_id) where user_id is not null do update
    set status = 'active',
        access_role = 'member',
        job_title = coalesce(excluded.job_title, public.workspace_members.job_title),
        updated_at = now();

  update public.profiles
  set onboarding_role = 'member', onboarding_status = 'completed', updated_at = now()
  where id = v_uid;

  insert into public.join_attempts (user_id, workspace_hint, success) values (v_uid, left(v_name, 120), true);
  return v_workspace;
end;
$$;

-- ---------------------------------------------------------------------------
-- Deterministic join code (owner only). Used by the test fixture so reviewers
-- get a stable, documented team identifier.
-- ---------------------------------------------------------------------------
create or replace function public.set_workspace_join_code(p_workspace uuid, p_code text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text := upper(nullif(trim(p_code), ''));
  v_hash text;
begin
  if auth.uid() is null or not public.is_workspace_owner(p_workspace) then
    raise exception 'not authorized';
  end if;
  if v_code is null or length(v_code) < 4 then
    raise exception 'code too short';
  end if;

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

-- ---------------------------------------------------------------------------
-- Explicit ownership transfer (the only way to grant ownership besides
-- creating the project). Owner-only.
-- ---------------------------------------------------------------------------
create or replace function public.transfer_workspace_ownership(p_workspace uuid, p_member uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_new_user uuid;
begin
  if auth.uid() is null or not public.is_workspace_owner(p_workspace) then
    raise exception 'not authorized';
  end if;

  select user_id into v_new_user
  from public.workspace_members
  where id = p_member and workspace_id = p_workspace and status = 'active';

  if v_new_user is null then
    raise exception 'target member is not an active member with a linked account';
  end if;

  update public.workspaces set owner_id = v_new_user, updated_at = now() where id = p_workspace;

  update public.workspace_members
  set access_role = 'member', updated_at = now()
  where workspace_id = p_workspace and user_id is distinct from v_new_user and access_role = 'owner';

  update public.workspace_members
  set access_role = 'owner', updated_at = now()
  where id = p_member;
end;
$$;

-- ---------------------------------------------------------------------------
-- Keep the legacy bootstrap RPC consistent: record owner_id at creation too.
-- ---------------------------------------------------------------------------
create or replace function public.create_workspace(p_name text, p_slug text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := nullif(trim(p_name), '');
  v_slug text := lower(nullif(trim(p_slug), ''));
  v_display text;
  v_initials text;
  v_workspace uuid;
begin
  if v_uid is null then raise exception 'authentication required'; end if;
  if v_name is null then raise exception 'workspace name is required'; end if;
  if v_slug is null then raise exception 'workspace slug is required'; end if;

  select coalesce(nullif(display_name, ''), 'Owner'), nullif(initials, '')
    into v_display, v_initials
  from public.profiles
  where id = v_uid;

  v_display := coalesce(v_display, 'Owner');
  v_initials := coalesce(v_initials, upper(left(v_display, 2)));

  insert into public.workspaces (name, slug, owner_id, created_by)
  values (v_name, v_slug, v_uid, v_uid)
  returning id into v_workspace;

  insert into public.workspace_members (
    workspace_id, user_id, display_name, initials, access_role, status
  )
  values (v_workspace, v_uid, v_display, v_initials, 'owner', 'active');

  return v_workspace;
end;
$$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
grant execute on function public.create_workspace_for_owner(text, text) to authenticated;
grant execute on function public.join_workspace_with_code(text, text, text) to authenticated;
grant execute on function public.set_workspace_join_code(uuid, text) to authenticated;
grant execute on function public.transfer_workspace_ownership(uuid, uuid) to authenticated;
