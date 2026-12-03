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

  v_code := upper(substr(replace(replace(encode(extensions.gen_random_bytes(8), 'base32'), '=', ''), 'O', '0'), 1, 8));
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
