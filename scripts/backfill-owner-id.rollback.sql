-- Rollback for scripts/backfill-owner-id.prod.sql
--
-- Only reverts rows recorded in public._backfill_owner_id_audit, and only when
-- the current owner_id still equals the value the backfill wrote. Explicit
-- ownership transfers that happened after the backfill are left untouched.
--
-- Usage:
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/backfill-owner-id.rollback.sql

\set ON_ERROR_STOP on
BEGIN;

create table if not exists public._backfill_owner_id_audit (
  workspace_id uuid primary key,
  prior_owner_id uuid,
  new_owner_id uuid not null,
  source text not null,
  audited_at timestamptz not null default now()
);

\echo '=== ROLLBACK: rows that will be reverted ==='
select count(*) as revertible_rows
from public.workspaces w
join public._backfill_owner_id_audit a on a.workspace_id = w.id
where w.owner_id = a.new_owner_id;

update public.workspaces w
set owner_id = a.prior_owner_id,
    updated_at = now()
from public._backfill_owner_id_audit a
where w.id = a.workspace_id
  and w.owner_id = a.new_owner_id;

\echo '=== POST-ROLLBACK: NULL owner_id ==='
select count(*) as null_after_rollback
from public.workspaces
where owner_id is null;

-- Keep the audit table for the incident record; drop it manually after review:
--   drop table public._backfill_owner_id_audit;

COMMIT;
