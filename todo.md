▼Todo
[x] Make project Owner derive purely from workspaces.owner_id (server-side, never self-selected)
[x] Remove the set_onboarding_role escalation RPC and role-selection step
[x] Treat job_title as descriptive only; joining always creates access_role = member
[x] Add explicit ownership transfer (owner-only) and deterministic join-code RPC
[x] Rewrite onboarding APIs: create project, join team, finish setup
[x] Add test-mode flag (ONBOARDING_TEST_MODE) with fixture info + seed endpoints
[x] Redesign onboarding UI as create/join path selection with a stepper
[x] Apply migration 20251202000000 to local Supabase and backfill owner_id
[x] Add acceptance tests (/tests/onboarding.e2e.mjs) covering requirements 1-7
[x] Run tsc, lint, unit tests, e2e tests and production build; all pass

Notes:
- New migration: 20251202000000_ownership_and_job_title.sql (12 migrations applied).
- Owner = workspaces.owner_id; is_workspace_owner(_or_admin) derives from it.
- Members cannot edit task details, manage the team, manage join codes, transfer
  ownership, or complete unassigned tasks — enforced by RLS + SECURITY DEFINER RPCs.
- A member with the job title "Owner" has no elevated access (covered by tests).
- Join errors never reveal whether the team name or the ID was wrong.
- Test fixture: team "Onboarding Test Team", ID TESTTEAM,
  owner.test@sprintblitz.dev / member.test@sprintblitz.dev (password SprintBlitz123!).
- npm test (12), npm run test:e2e (9), npx tsc --noEmit, npm run lint, npm run build pass.
