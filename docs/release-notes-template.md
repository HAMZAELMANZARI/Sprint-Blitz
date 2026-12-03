# Release Notes — <Version / Date>

<!-- Copy this file per release, e.g. docs/releases/2026-12-03-onboarding-v2.md -->

## Summary
<One or two sentences describing the release and who it affects.>

## Highlights
- Project ownership is now derived solely from `workspaces.owner_id`.
- Job title is descriptive only and grants no permissions.
- Onboarding offers two explicit paths: create a project or join a team.
- Members can only complete tasks assigned to them; all management actions are owner-only.

## Breaking changes
- The self-selected onboarding role (`set_onboarding_role`) was removed.
- Joining always creates `access_role = 'member'`, regardless of job title.
- Owner-only actions now return `403` for members instead of silently succeeding.

## Database
- Migration: `20251202000000_ownership_and_job_title.sql`.
- Backfill: `scripts/backfill-owner-id.prod.sql` (idempotent, audited).
- Monitor: `scripts/check-owner-null.sql` (daily, fails on NULL/dangling owner).
- Rollback: `scripts/backfill-owner-id.rollback.sql` (scoped, ownership-safe).
- Post-check: `remaining_null_owner = 0`, `orphan_owner_refs = 0`.

## Security
- Privilege-escalation tests: member with job title "Owner" has no elevated access.
- RLS + SECURITY DEFINER RPCs enforce owner-only management operations.
- Join errors are non-revealing and identical across failure cases.
- Join attempts rate-limited (10 / 10 minutes per user).

## Rollout
| Stage | Scope | Duration | Status |
|---|---|---|---|
| 1 | 5% of new users | 24h | |
| 2 | 25% | 24h | |
| 3 | 100% | — | |

## Verification
- `npm test` — 12/12
- `npm run test:e2e` — 9/9
- `npx tsc --noEmit` — clean
- `npm run lint` — clean
- `npm run build` — success

## Rollback
<Describe how to disable the rollout and, if needed, run the rollback script.
Include the exact command and who is authorized to run it.>

## Known issues / follow-ups
- <e.g. production telemetry dashboards, staged-rollout flag, NODE_ENV guard for test mode>

## Contacts
- Release owner: <name>
- Security reviewer: <name>
- On-call: <rotation / channel>
