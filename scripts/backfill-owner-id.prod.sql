-- Production backfill for public.workspaces.owner_id
--
-- Safe and idempotent:
--   * Never overwrites a non-NULL owner_id.
--   * Uses active owner/admin membership first, then created_by.
--   * job_title is NOT referenced anywhere.
--   * Aborts (ROLLBACK) if any workspace is still NULL after the update, so
--     unresolvable workspaces must be reviewed and fixed manually first.
--
-- Usage:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/backfill-owner-id.prod.sql
-- Writes the audit export to ./backfill-owner-id-audit.csv before COMMIT.
-- Rename/archive that file after the run.

\set ON_ERROR_STOP on
BEGIN;

-- ---------------------------------------------------------------------------
-- 1) PRE-CHECK
-- ---------------------------------------------------------------------------
\echo '=== PRE-CHECK: total workspaces ==='
select count(*) as total_workspaces from public.workspaces;

\echo '=== PRE-CHECK: workspaces with NULL owner_id ==='
select count(*) as null_owner_count from public.workspaces where owner_id is null;

\echo '=== PRE-CHECK: sample of NULL-owner workspaces ==='
select id, name, created_at
from public.workspaces
where owner_id is null
order by created_at
limit 20;

-- ---------------------------------------------------------------------------
-- 2) AUDIT TABLE (only rows this run actually changes)
-- ---------------------------------------------------------------------------
create table if not exists public._backfill_owner_id_audit (
  workspace_id uuid primary key,
  prior_owner_id uuid,
  new_owner_id uuid not null,
  source text not null check (source in ('membership', 'created_by')),
  audited_at timestamptz not null default now()
);

-- Explicit owner/admin membership first, then the creator as a fallback.
insert into public._backfill_owner_id_audit (workspace_id, prior_owner_id, new_owner_id, source)
select
  w.id,
  w.owner_id,
  coalesce(sub.user_id, w.created_by) as new_owner_id,
  case when sub.user_id is not null then 'membership' else 'created_by' end as source
from public.workspaces w
left join lateral (
  select m.user_id
  from public.workspace_members m
  where m.workspace_id = w.id
    and m.user_id is not null
    and m.status = 'active'
    and m.access_role in ('owner', 'admin')
  order by (m.access_role = 'owner') desc, m.created_at asc
  limit 1
) sub on true
where w.owner_id is null
  and coalesce(sub.user_id, w.created_by) is not null
on conflict (workspace_id) do nothing;

\echo '=== BACKFILL: rows pending update ==='
select count(*) as pending_updates
from public._backfill_owner_id_audit a
join public.workspaces w on w.id = a.workspace_id
where w.owner_id is null;

update public.workspaces w
set owner_id = a.new_owner_id,
    updated_at = now()
from public._backfill_owner_id_audit a
where w.id = a.workspace_id
  and w.owner_id is null;

-- ---------------------------------------------------------------------------
-- 3) MANUAL REVIEW (reported, never modified)
-- ---------------------------------------------------------------------------
\echo '=== REVIEW REQUIRED: NULL owner_id, no owner/admin member, no created_by ==='
select w.id, w.name, w.created_at
from public.workspaces w
where w.owner_id is null
  and w.created_by is null
  and not exists (
    select 1
    from public.workspace_members m
    where m.workspace_id = w.id
      and m.user_id is not null
      and m.status = 'active'
      and m.access_role in ('owner', 'admin')
  )
order by w.created_at;

-- ---------------------------------------------------------------------------
-- 4) POST-CHECK (abort if anything is wrong)
-- ---------------------------------------------------------------------------
\echo '=== POST-CHECK ==='
select
  (select count(*) from public.workspaces where owner_id is null) as remaining_null_owner,
  (
    select count(*)
    from public.workspaces w
    left join auth.users u on u.id = w.owner_id
    where w.owner_id is not null and u.id is null
  ) as orphan_owner_refs,
  (select count(*) from public._backfill_owner_id_audit) as audit_rows;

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
    raise exception 'post-check failed: % orphan owner reference(s)', v_orphan;
  end if;
  if v_null > 0 then
    raise exception
      'post-check failed: % workspace(s) still have NULL owner_id; review the list above, assign owners manually, then re-run',
      v_null;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 5) AUDIT EXPORT (only after post-checks pass, still before COMMIT)
-- ---------------------------------------------------------------------------
\echo '=== AUDIT EXPORT ==='
\echo 'Writing audit rows to backfill-owner-id-audit.csv'
\copy (select * from public._backfill_owner_id_audit order by audited_at) to 'backfill-owner-id-audit.csv' csv header

COMMIT;
