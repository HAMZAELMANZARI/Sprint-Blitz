-- Daily monitor: fail if any workspace has no owner or a dangling owner.
--
-- Read-only. Exits non-zero when run with ON_ERROR_STOP=1 because the DO block
-- raises an exception on failure.
--
-- Usage:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/check-owner-null.sql

\set ON_ERROR_STOP on

\echo '=== workspaces with NULL owner_id ==='
select count(*) as null_owner_count from public.workspaces where owner_id is null;

\echo '=== details (first 50) ==='
select id, name, created_at
from public.workspaces
where owner_id is null
order by created_at
limit 50;

\echo '=== orphan owner references ==='
select count(*) as orphan_owner_refs
from public.workspaces w
left join auth.users u on u.id = w.owner_id
where w.owner_id is not null
  and u.id is null;

do $$
declare
  v_null int;
  v_orphan int;
begin
  select count(*) into v_null from public.workspaces where owner_id is null;
  select count(*)
    into v_orphan
  from public.workspaces w
  left join auth.users u on u.id = w.owner_id
  where w.owner_id is not null and u.id is null;

  if v_orphan > 0 then
    raise exception 'owner monitor FAILED: % orphan owner reference(s)', v_orphan;
  end if;
  if v_null > 0 then
    raise exception 'owner monitor FAILED: % workspace(s) without an owner', v_null;
  end if;

  raise notice 'owner monitor OK: every workspace has a valid owner';
end $$;
