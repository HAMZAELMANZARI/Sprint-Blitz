-- Ensure every workspace has the default active/planned sprint buckets expected by the UI.

insert into public.sprints (workspace_id, name, sequence, status, capacity_pts)
select w.id, 'Sprint 24: Core Updates', 24, 'active', 40
from public.workspaces w
where not exists (
  select 1 from public.sprints s
  where s.workspace_id = w.id and s.sequence = 24
)
on conflict (workspace_id, sequence) do nothing;

insert into public.sprints (workspace_id, name, sequence, status, capacity_pts)
select w.id, 'Sprint 25: Upcoming', 25, 'planned', 40
from public.workspaces w
where not exists (
  select 1 from public.sprints s
  where s.workspace_id = w.id and s.sequence = 25
)
on conflict (workspace_id, sequence) do nothing;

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
  on conflict (workspace_id, user_id) do nothing;

  v_code := public.generate_workspace_join_code(v_workspace);

  update public.profiles
  set onboarding_role = 'owner', onboarding_status = 'role_selected', updated_at = now()
  where id = v_uid;

  return jsonb_build_object('workspace_id', v_workspace, 'join_code', v_code, 'slug', v_slug);
end;
$$;
