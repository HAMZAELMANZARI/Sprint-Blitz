-- Sprint Blitz — RLS helpers, RPCs, and deny-by-default policies.

-- ---------------------------------------------------------------------------
-- Membership helpers (SECURITY DEFINER to avoid recursive RLS on members)
-- ---------------------------------------------------------------------------
create or replace function public.is_workspace_member(p_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.workspace_members m
    where m.workspace_id = p_workspace
      and m.user_id = auth.uid()
      and m.status = 'active'
  );
$$;

create or replace function public.has_workspace_role(
  p_workspace uuid,
  p_roles public.membership_role[]
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.workspace_members m
    where m.workspace_id = p_workspace
      and m.user_id = auth.uid()
      and m.status = 'active'
      and m.access_role = any (p_roles)
  );
$$;

create or replace function public.current_member_id(p_workspace uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select m.id
  from public.workspace_members m
  where m.workspace_id = p_workspace
    and m.user_id = auth.uid()
    and m.status = 'active'
  limit 1;
$$;

-- ---------------------------------------------------------------------------
-- RPC: bootstrap a workspace + owner membership atomically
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
  if v_uid is null then
    raise exception 'authentication required';
  end if;
  if v_name is null then
    raise exception 'workspace name is required';
  end if;
  if v_slug is null then
    raise exception 'workspace slug is required';
  end if;

  select coalesce(nullif(display_name, ''), 'Owner'), nullif(initials, '')
    into v_display, v_initials
  from public.profiles
  where id = v_uid;

  v_display := coalesce(v_display, 'Owner');
  v_initials := coalesce(v_initials, upper(left(v_display, 2)));

  insert into public.workspaces (name, slug, created_by)
  values (v_name, v_slug, v_uid)
  returning id into v_workspace;

  insert into public.workspace_members (
    workspace_id, user_id, display_name, initials, access_role, status
  )
  values (v_workspace, v_uid, v_display, v_initials, 'owner', 'active');

  return v_workspace;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: atomically allocate the next SB-n key for a workspace
-- ---------------------------------------------------------------------------
create or replace function public.next_task_key(p_workspace uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_next bigint;
begin
  if auth.uid() is null or not public.is_workspace_member(p_workspace) then
    raise exception 'not a member of this workspace';
  end if;

  update public.workspaces
  set task_key_counter = task_key_counter + 1
  where id = p_workspace
  returning task_key_counter into v_next;

  if v_next is null then
    raise exception 'workspace not found';
  end if;

  return 'SB-' || v_next;
end;
$$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;

grant execute on function public.is_workspace_member(uuid) to authenticated;
grant execute on function public.has_workspace_role(uuid, public.membership_role[]) to authenticated;
grant execute on function public.current_member_id(uuid) to authenticated;
grant execute on function public.create_workspace(text, text) to authenticated;
grant execute on function public.next_task_key(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Enable RLS (deny by default)
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.sprints enable row level security;
alter table public.tasks enable row level security;
alter table public.task_checklist_items enable row level security;
alter table public.task_comments enable row level security;
alter table public.task_activity_log enable row level security;
alter table public.task_attachments enable row level security;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = auth.uid());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ---------------------------------------------------------------------------
-- workspaces
-- ---------------------------------------------------------------------------
drop policy if exists workspaces_select_member on public.workspaces;
create policy workspaces_select_member on public.workspaces
  for select to authenticated
  using (public.is_workspace_member(id));

drop policy if exists workspaces_update_admin on public.workspaces;
create policy workspaces_update_admin on public.workspaces
  for update to authenticated
  using (public.has_workspace_role(id, array['owner', 'admin']::public.membership_role[]))
  with check (public.has_workspace_role(id, array['owner', 'admin']::public.membership_role[]));

drop policy if exists workspaces_delete_owner on public.workspaces;
create policy workspaces_delete_owner on public.workspaces
  for delete to authenticated
  using (public.has_workspace_role(id, array['owner']::public.membership_role[]));

-- ---------------------------------------------------------------------------
-- workspace_members
-- ---------------------------------------------------------------------------
drop policy if exists workspace_members_select_member on public.workspace_members;
create policy workspace_members_select_member on public.workspace_members
  for select to authenticated
  using (public.is_workspace_member(workspace_id));

drop policy if exists workspace_members_insert_admin on public.workspace_members;
create policy workspace_members_insert_admin on public.workspace_members
  for insert to authenticated
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin']::public.membership_role[]));

drop policy if exists workspace_members_update_admin on public.workspace_members;
create policy workspace_members_update_admin on public.workspace_members
  for update to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']::public.membership_role[]))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin']::public.membership_role[]));

drop policy if exists workspace_members_delete_admin on public.workspace_members;
create policy workspace_members_delete_admin on public.workspace_members
  for delete to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']::public.membership_role[]));

-- ---------------------------------------------------------------------------
-- sprints
-- ---------------------------------------------------------------------------
drop policy if exists sprints_select_member on public.sprints;
create policy sprints_select_member on public.sprints
  for select to authenticated
  using (public.is_workspace_member(workspace_id));

drop policy if exists sprints_insert_writer on public.sprints;
create policy sprints_insert_writer on public.sprints
  for insert to authenticated
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin', 'member']::public.membership_role[]));

drop policy if exists sprints_update_writer on public.sprints;
create policy sprints_update_writer on public.sprints
  for update to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin', 'member']::public.membership_role[]))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin', 'member']::public.membership_role[]));

drop policy if exists sprints_delete_writer on public.sprints;
create policy sprints_delete_writer on public.sprints
  for delete to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin', 'member']::public.membership_role[]));

-- ---------------------------------------------------------------------------
-- tasks
-- ---------------------------------------------------------------------------
drop policy if exists tasks_select_member on public.tasks;
create policy tasks_select_member on public.tasks
  for select to authenticated
  using (public.is_workspace_member(workspace_id));

drop policy if exists tasks_insert_writer on public.tasks;
create policy tasks_insert_writer on public.tasks
  for insert to authenticated
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin', 'member']::public.membership_role[]));

drop policy if exists tasks_update_writer on public.tasks;
create policy tasks_update_writer on public.tasks
  for update to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin', 'member']::public.membership_role[]))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin', 'member']::public.membership_role[]));

drop policy if exists tasks_delete_writer on public.tasks;
create policy tasks_delete_writer on public.tasks
  for delete to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin', 'member']::public.membership_role[]));

-- ---------------------------------------------------------------------------
-- task_checklist_items
-- ---------------------------------------------------------------------------
drop policy if exists checklist_select_member on public.task_checklist_items;
create policy checklist_select_member on public.task_checklist_items
  for select to authenticated
  using (public.is_workspace_member(workspace_id));

drop policy if exists checklist_insert_writer on public.task_checklist_items;
create policy checklist_insert_writer on public.task_checklist_items
  for insert to authenticated
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin', 'member']::public.membership_role[]));

drop policy if exists checklist_update_writer on public.task_checklist_items;
create policy checklist_update_writer on public.task_checklist_items
  for update to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin', 'member']::public.membership_role[]))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin', 'member']::public.membership_role[]));

drop policy if exists checklist_delete_writer on public.task_checklist_items;
create policy checklist_delete_writer on public.task_checklist_items
  for delete to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin', 'member']::public.membership_role[]));

-- ---------------------------------------------------------------------------
-- task_comments
-- ---------------------------------------------------------------------------
drop policy if exists comments_select_member on public.task_comments;
create policy comments_select_member on public.task_comments
  for select to authenticated
  using (public.is_workspace_member(workspace_id));

drop policy if exists comments_insert_writer on public.task_comments;
create policy comments_insert_writer on public.task_comments
  for insert to authenticated
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin', 'member']::public.membership_role[]));

drop policy if exists comments_update_author on public.task_comments;
create policy comments_update_author on public.task_comments
  for update to authenticated
  using (
    author_member_id = public.current_member_id(workspace_id)
    or public.has_workspace_role(workspace_id, array['owner', 'admin']::public.membership_role[])
  )
  with check (
    author_member_id = public.current_member_id(workspace_id)
    or public.has_workspace_role(workspace_id, array['owner', 'admin']::public.membership_role[])
  );

drop policy if exists comments_delete_author on public.task_comments;
create policy comments_delete_author on public.task_comments
  for delete to authenticated
  using (
    author_member_id = public.current_member_id(workspace_id)
    or public.has_workspace_role(workspace_id, array['owner', 'admin']::public.membership_role[])
  );

-- ---------------------------------------------------------------------------
-- task_activity_log (read-only for members; written by triggers/service role)
-- ---------------------------------------------------------------------------
drop policy if exists activity_select_member on public.task_activity_log;
create policy activity_select_member on public.task_activity_log
  for select to authenticated
  using (public.is_workspace_member(workspace_id));

-- ---------------------------------------------------------------------------
-- task_attachments
-- ---------------------------------------------------------------------------
drop policy if exists attachments_select_member on public.task_attachments;
create policy attachments_select_member on public.task_attachments
  for select to authenticated
  using (public.is_workspace_member(workspace_id));

drop policy if exists attachments_insert_writer on public.task_attachments;
create policy attachments_insert_writer on public.task_attachments
  for insert to authenticated
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin', 'member']::public.membership_role[]));

drop policy if exists attachments_delete_writer on public.task_attachments;
create policy attachments_delete_writer on public.task_attachments
  for delete to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin', 'member']::public.membership_role[]));
