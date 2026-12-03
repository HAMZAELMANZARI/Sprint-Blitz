-- Atomic plan approval / discard for uploaded task plans.
create or replace function public.approve_plan(p_draft_id uuid, p_tasks jsonb)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_draft public.generated_plan_drafts%rowtype;
  v_sprint uuid;
  v_task jsonb;
  v_assignee uuid;
  v_priority public.task_priority;
  v_status public.task_status;
  v_signal public.task_signal;
  v_due date;
  v_estimate integer;
  v_key bigint;
  v_count integer := 0;
  i integer;
begin
  if auth.uid() is null then
    raise exception 'authentication required';
  end if;

  select * into v_draft
  from public.generated_plan_drafts
  where id = p_draft_id
  for update;

  if not found then
    raise exception 'plan not found';
  end if;
  if not public.is_workspace_owner_or_admin(v_draft.workspace_id) then
    raise exception 'not authorized';
  end if;
  if v_draft.status <> 'draft' then
    raise exception 'plan is not editable';
  end if;
  if jsonb_typeof(p_tasks) <> 'array' then
    raise exception 'tasks must be an array';
  end if;
  if jsonb_array_length(p_tasks) = 0 or jsonb_array_length(p_tasks) > 500 then
    raise exception 'plan must contain between 1 and 500 tasks';
  end if;

  select id into v_sprint
  from public.sprints
  where workspace_id = v_draft.workspace_id and status = 'active'
  order by sequence
  limit 1;
  if v_sprint is null then
    select id into v_sprint
    from public.sprints
    where workspace_id = v_draft.workspace_id
    order by sequence
    limit 1;
  end if;

  for i in 0 .. jsonb_array_length(p_tasks) - 1 loop
    v_task := p_tasks -> i;
    if jsonb_typeof(v_task) <> 'object' then
      raise exception 'every plan task must be an object';
    end if;
    if nullif(trim(v_task ->> 'title'), '') is null then
      raise exception 'every plan task needs a title';
    end if;

    v_assignee := null;
    if nullif(v_task ->> 'assignee_member_id', '') is not null then
      select id into v_assignee
      from public.workspace_members
      where id = (v_task ->> 'assignee_member_id')::uuid
        and workspace_id = v_draft.workspace_id
        and status = 'active';
      if v_assignee is null then
        raise exception 'plan contains an assignee who is not on the team';
      end if;
    end if;

    v_estimate := nullif(v_task ->> 'estimate_pts', '')::integer;
    if v_estimate is not null and v_estimate < 0 then
      raise exception 'plan contains a negative estimate';
    end if;
    v_priority := coalesce(nullif(v_task ->> 'priority', '')::public.task_priority, 'P2');
    v_status := coalesce(nullif(v_task ->> 'status', '')::public.task_status, 'todo');
    v_signal := coalesce(nullif(v_task ->> 'signal', '')::public.task_signal, 'none');
    v_due := nullif(v_task ->> 'due_date', '')::date;

    update public.workspaces
    set task_key_counter = task_key_counter + 1
    where id = v_draft.workspace_id
    returning task_key_counter into v_key;

    insert into public.tasks (
      workspace_id, sprint_id, task_key, title, description, status, signal,
      assignee_member_id, estimate_pts, position, created_by, priority, due_date, source
    )
    values (
      v_draft.workspace_id,
      v_sprint,
      'SB-' || v_key,
      trim(v_task ->> 'title'),
      coalesce(v_task ->> 'description', ''),
      v_status,
      v_signal,
      v_assignee,
      v_estimate,
      i::double precision,
      auth.uid(),
      v_priority,
      v_due,
      'upload'
    );

    v_count := v_count + 1;
  end loop;

  update public.generated_plan_drafts
  set status = 'approved', approved_at = now(), approved_by = auth.uid()
  where id = p_draft_id;

  update public.workspaces
  set setup_completed = true,
      onboarding_completed_at = coalesce(onboarding_completed_at, now()),
      updated_at = now()
  where id = v_draft.workspace_id;

  update public.profiles
  set onboarding_status = 'completed', updated_at = now()
  where id = auth.uid();

  return v_count;
end;
$$;

create or replace function public.discard_plan(p_draft_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_workspace uuid;
begin
  if auth.uid() is null then
    raise exception 'authentication required';
  end if;
  select workspace_id into v_workspace from public.generated_plan_drafts where id = p_draft_id;
  if v_workspace is null then
    raise exception 'plan not found';
  end if;
  if not public.is_workspace_owner_or_admin(v_workspace) then
    raise exception 'not authorized';
  end if;
  update public.generated_plan_drafts set status = 'discarded' where id = p_draft_id and status = 'draft';
end;
$$;

grant execute on function public.approve_plan(uuid, jsonb) to authenticated;
grant execute on function public.discard_plan(uuid) to authenticated;
