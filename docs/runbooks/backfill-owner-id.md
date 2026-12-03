# TASK: Backfill `public.workspaces.owner_id` (repo-accurate)

## Role
You are a database migration agent operating against a PostgreSQL database that
uses this repository's Supabase schema. Backfill `workspaces.owner_id` safely,
with pre/post verification, an audit export, and a tested rollback path.

## Context
- Ownership is stored in `public.workspaces.owner_id` (FK to `auth.users(id)`).
- Membership lives in `public.workspace_members`; the role column is
  `access_role` (enum `membership_role`: `owner|admin|member|viewer`) and the
  status column is `status` (enum `member_status`: `active|invited|inactive`).
- There is **no** `team_members`, `team_member.role`, `users`, or `joined_at`.
  Use `workspace_members`, `access_role`, `auth.users`, and `created_at`.
- `job_title` is descriptive only and MUST NOT be used anywhere in this backfill.
- Migration `20251202000000_ownership_and_job_title.sql` already backfills once.
  This script is the production-safe, audited, idempotent re-run.

## Hard constraints
1. Run inside a single transaction with `ON_ERROR_STOP`.
2. Never overwrite a non-NULL `owner_id`.
3. Never delete or archive workspaces automatically — only report them.
4. Produce a CSV audit export before committing.
5. Abort (ROLLBACK) if a post-check fails.
6. Never reference `job_title` in the selection logic.

## Files
- `scripts/backfill-owner-id.prod.sql` — pre-check, audit, update, export, post-check, commit.
- `scripts/backfill-owner-id.rollback.sql` — scoped, ownership-safe rollback.
- `scripts/check-owner-null.sql` — daily monitor (separate task).

## Steps
1. Take a full backup:
   ```bash
   pg_dump "$DATABASE_URL" -Fc -f "backup-pre-backfill-$(date +%F-%H%M).dump"
   ```
2. Rehearse on a production-like staging database:
   ```bash
   psql "$STAGING_DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/backfill-owner-id.prod.sql
   ```
3. Run against production only after staging passes:
   ```bash
   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/backfill-owner-id.prod.sql
   ```
4. The script writes `./backfill-owner-id-audit.csv` before `COMMIT`. Rename it
   (e.g. `backfill-owner-id-audit-$(date +%F).csv`) and archive it with the
   release artifacts.
5. Record pre/post counts in the rollout checklist
   (`docs/runbooks/onboarding-v2-rollout.md`).

## Backfill strategy (implemented)
1. Active `owner`/`admin` membership for the workspace, preferring `owner`,
   then earliest `created_at`.
2. Fallback to `workspaces.created_by`.
3. Workspaces with neither are printed under `REVIEW REQUIRED` and left NULL.

Because the script aborts when any NULL remains, resolve `REVIEW REQUIRED`
workspaces manually (assign `created_by` or ownership through your normal
ownership-transfer process) and re-run. Do not widen the automation to silently
pick arbitrary members.

## Rollback
Test on staging first:
```bash
psql "$STAGING_DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/backfill-owner-id.rollback.sql
```
The rollback only reverts rows recorded in `_backfill_owner_id_audit` whose
current `owner_id` still equals the value the backfill wrote, so later explicit
ownership transfers are preserved.

## Acceptance criteria
- [ ] Staging run completed with documented pre/post counts.
- [ ] Production pre-check recorded (total, null count, sample).
- [ ] Production post-check: `remaining_null_owner = 0` and `orphan_owner_refs = 0`.
- [ ] Workspaces with no owner/admin and no `created_by` listed under `REVIEW REQUIRED` and NOT auto-modified.
- [ ] `_backfill_owner_id_audit` exported to CSV and archived.
- [ ] Rollback exercised on staging before production.
- [ ] No `job_title` reference in the backfill logic.

## Deliverables
1. Captured pre/post psql logs.
2. Audit CSV.
3. Short report: counts, strategy used, review-required exceptions, sign-off.
