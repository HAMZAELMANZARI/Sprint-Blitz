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
          when public.profiles.onboarding_status = 'completed' then 'completed'::public.onboarding_status
          else 'role_selected'::public.onboarding_status
        end,
        updated_at = now();
end;
$$;
