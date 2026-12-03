# TASK: Execute the Onboarding V2 production rollout checklist (repo-accurate)

## Role
You are a release/deployment agent shipping the onboarding flow where project
ownership (`workspaces.owner_id`) is separate from job title.

## Objective
Ship Onboarding V2 safely, with verified security guarantees, the DB backfill,
telemetry, and a documented rollback path. Work top-to-bottom; do not advance
while an item is unchecked. Record owner, date, and evidence (log/file link) per
item.

## Reality check / known gaps (close before production)
This repository is a local Supabase + Next.js app. The following are **not yet
present** and must be provided by the deployment platform or a follow-up PR:
- No `ONBOARDING_V2` feature flag. Staged rollout requires a flag/edge gate or
  the rollout in section 5 cannot be executed as written.
- No production telemetry, dashboards, or alerting (section 4).
- `ONBOARDING_TEST_MODE` has no `NODE_ENV=production` runtime guard yet. Add one
  (e.g. return false / throw when `NODE_ENV === 'production'`) before enabling
  prod deploy.
- No deployment pipeline in-repo.

Do not check a box that depends on these until they exist.

---

## 1) Pre-deploy — Code and configuration
- [ ] `npm test` passes fully (12/12).
- [ ] `npm run test:e2e` passes fully (9/9).
- [ ] `npx tsc --noEmit` is clean.
- [ ] `npm run lint` is clean.
- [ ] `npm run build` succeeds.
- [ ] No authorization branch reads `job_title`. Verify:
      `grep -rn "job_title" app lib components supabase | grep -iv "describe\|display\|jobTitle:"`
      (writes in `join_workspace_with_code` and the member PATCH route are expected;
      there must be no `if (... job_title ...)` permission logic).
- [ ] `ONBOARDING_TEST_MODE=false` in the production environment.
- [ ] Runtime guard blocks `ONBOARDING_TEST_MODE` when `NODE_ENV=production`.
- [ ] Test fixtures are absent from the production bundle/env.
- [ ] Staged-rollout flag/gate exists and defaults to off (see known gaps).

## 2) Database
- [ ] Recent full backup (`pg_dump -Fc`) taken and integrity-checked.
- [ ] Migration `20251202000000_ownership_and_job_title.sql` applied on staging.
- [ ] `scripts/backfill-owner-id.prod.sql` rehearsed on production-like staging.
- [ ] Pre-check recorded (total workspaces, NULL count).
- [ ] Post-check: `remaining_null_owner = 0`, `orphan_owner_refs = 0`.
- [ ] `REVIEW REQUIRED` workspaces (no owner/admin, no `created_by`) listed and reviewed.
- [ ] `scripts/backfill-owner-id.rollback.sql` tested on staging.
- [ ] `_backfill_owner_id_audit` exported to CSV and archived.
- [ ] `scripts/check-owner-null.sql` wired as a daily job.

## 3) Security and permissions
Backed by `tests/onboarding.e2e.mjs`; re-run against the release candidate.
- [ ] Member whose job title is "Owner" has no owner permissions (test 2/3).
- [ ] Member cannot edit task details or manage the team (test 3).
- [ ] Member cannot complete an unassigned task (test 4).
- [ ] Member is denied owner-only RPCs/endpoints — join-code read/rotate/set,
      ownership transfer, finish onboarding — and gets `403` from the API routes
      (`/api/workspaces/[id]/join-code`, `/api/workspaces/[id]/members/[memberId]`,
      `/api/workspaces/[id]/ownership`, `/api/workspaces/[id]/plans/...`,
      `/api/workspaces/[id]/tasks/upload`) (test 5).
- [ ] Join errors are identical across failure cases and status is the same (test 6).
- [ ] Rate limiting on join is active: `join_workspace_with_code` allows at most
      10 attempts / 10 minutes per user via `join_attempts`; burst-test it.
- [ ] No team ID/join identifier or secrets appear in logs. Note:
      `join_attempts.workspace_hint` stores the team *name*, never the code.
- [ ] Non-members cannot read or write workspace data (RLS; test 7).
- [ ] `set_onboarding_role` does not exist (dropped; test 7).

## 4) Telemetry and monitoring (not implemented in repo — provision first)
- [ ] Dashboard for onboarding events: start, path selected, success, failure, abandon.
- [ ] Alert on elevated `403` rate for project/task management endpoints.
- [ ] Alert on elevated failed join attempts (`join_attempts.success = false`).
- [ ] Daily `scripts/check-owner-null.sql` run; alert on non-zero exit.

## 5) Rollout plan (requires a flag/gate — see known gaps)
- [ ] Stage 1: 5% of new users for 24h; monitor errors and latency.
- [ ] Stage 2: 25% for 24h after Stage 1 is stable.
- [ ] Stage 3: 100% after Stage 2 is stable.
- [ ] Rollback verified: disabling the flag/gate restores the previous flow.

## 6) Communication and documentation
- [ ] `docs/onboarding-acceptance-tests.md` updated with throwaway credentials.
- [ ] `todo.md` updated with completion status.
- [ ] Support and on-call notified of the change and rollback steps.
- [ ] Release notes published from `docs/release-notes-template.md`.

## 7) Post-launch — 72 hours
- [ ] `remaining_null_owner = 0` confirmed daily.
- [ ] No privilege-escalation incidents in logs.
- [ ] Onboarding success rate within the expected range.
- [ ] `ONBOARDING_TEST_MODE=false` in staging if no longer needed.
- [ ] Pre/post reports and audit CSV archived.

---

## Sign-off

| Role | Name | Signature | Date |
|---|---|---|---|
| Deployment engineer | | | |
| Security reviewer | | | |
| Product owner | | | |

## Definition of done
- All applicable checklist items checked with evidence; known gaps explicitly resolved or waived.
- Backfill committed and verified (`remaining_null_owner = 0`).
- Rollout reached 100% with stable metrics.
- Rollback path documented and verified.
