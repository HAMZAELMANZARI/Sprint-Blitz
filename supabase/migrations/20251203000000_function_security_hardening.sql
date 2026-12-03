-- Supabase database linter hardening.
--
-- 0011: pin search_path on the two trigger functions that had none.
-- 0028: these SECURITY DEFINER RPCs are only ever called with a signed-in user
--       (or internally by other definer functions), never by anon. Remove the
--       default EXECUTE grant that PUBLIC/anon receive on new functions.
-- 0029: authenticated keeps EXECUTE because the app calls these RPCs with a
--       user JWT. Each function validates auth.uid()/membership before doing
--       privileged work, so that grant is intentional and must be preserved.

-- 0011: function_search_path_mutable
alter function public.touch_updated_at() set search_path = '';
alter function public.set_child_workspace() set search_path = '';

-- 0028: anon_security_definer_function_executable
revoke execute on function public.approve_plan(uuid, jsonb) from public, anon;
revoke execute on function public.complete_owner_onboarding(uuid) from public, anon;
revoke execute on function public.create_workspace(text, text) from public, anon;
revoke execute on function public.create_workspace_for_owner(text, text) from public, anon;
revoke execute on function public.current_member_id(uuid) from public, anon;
revoke execute on function public.discard_plan(uuid) from public, anon;
revoke execute on function public.enforce_member_task_update() from public, anon;
revoke execute on function public.generate_workspace_join_code(uuid) from public, anon;
revoke execute on function public.get_workspace_join_code(uuid) from public, anon;
revoke execute on function public.handle_new_user() from public, anon;
revoke execute on function public.has_workspace_role(uuid, public.membership_role[]) from public, anon;
revoke execute on function public.is_assigned_task(uuid) from public, anon;
revoke execute on function public.is_workspace_member(uuid) from public, anon;
revoke execute on function public.is_workspace_owner(uuid) from public, anon;
revoke execute on function public.is_workspace_owner_or_admin(uuid) from public, anon;
revoke execute on function public.join_workspace_with_code(text, text, text) from public, anon;
revoke execute on function public.next_task_key(uuid) from public, anon;
revoke execute on function public.rotate_workspace_join_code(uuid) from public, anon;
revoke execute on function public.set_workspace_join_code(uuid, text) from public, anon;
revoke execute on function public.transfer_workspace_ownership(uuid, uuid) from public, anon;

-- Prevent the default anon/PUBLIC grant from reappearing on new functions.
alter default privileges in schema public revoke execute on functions from public, anon;
