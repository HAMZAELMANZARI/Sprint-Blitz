-- The workspace_members uniqueness is a partial index. ON CONFLICT must repeat
-- the predicate so PostgreSQL can infer the index.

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

  insert into public.sprints (workspace_id, name, sequence, status, capacity_pts)
  values
    (v_workspace, 'Sprint 24: Core Updates', 24, 'active', 40),
    (v_workspace, 'Sprint 25: Upcoming', 25, 'planned', 40)
  on conflict (workspace_id, sequence) do nothing;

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
