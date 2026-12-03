# Onboarding & Ownership Acceptance Tests

## What changed

- **Ownership is data, not a choice.** A project's owner is the row in
  `workspaces.owner_id`, set when the project is created or when the current
  owner explicitly transfers it. There is no endpoint or RPC that lets a user
  select themselves as owner.
- **Job title is descriptive.** `workspace_members.job_title` is free text and
  is never read by any permission check. `join_workspace_with_code` always
  writes `access_role = 'member'`; a job title of `Owner` grants nothing.
- **Two onboarding paths.** Creating a project, or joining with a team name +
  team ID. The old `set_onboarding_role` RPC was dropped.
- **Test mode.** Set `ONBOARDING_TEST_MODE=true` to expose fixture info from
  `/api/onboarding/test-mode` and seed data via `/api/onboarding/test-seed`.

## Fixture (test mode only)

| Field        | Value                                                    |
| ------------ | -------------------------------------------------------- |
| Team name    | `Onboarding Test Team`                                   |
| Team ID      | `TESTTEAM`                                               |
| Owner login  | `owner.test@sprintblitz.dev` / `SprintBlitz123!`         |
| Member login | `member.test@sprintblitz.dev` / `SprintBlitz123!`        |
| Member title | `Owner` (deliberately misleading; grants no permissions) |

Seeding is idempotent: it reuses existing users/memberships and resets the join
code deterministically.

## How to run

```bash
# unit tests
npm test

# live acceptance tests (uses local Supabase + service role from .env.local)
npm run test:e2e
```

The suite lives in `tests/onboarding.e2e.mjs`. It talks to the database with the
same RPCs and RLS policies the Next.js routes call, so a pass proves the security
boundary itself holds even if the UI or API layer is bypassed.

## Requirement coverage

| # | Requirement                                             | Test |
| - | ------------------------------------------------------- | ---- |
| 1 | Create project → creator is owner                       | `1. creating a project makes the creator the owner` |
| 2 | Join with valid name + ID → member                      | `2. joining with the correct team name and ID creates a member` |
| 3 | Member titled "Owner" cannot edit tasks/manage team     | `3. member labelled "Owner" cannot edit task details or manage the team` |
| 4 | Member cannot complete an unassigned task               | `4. member cannot complete an unassigned task` |
| 5 | Member cannot use project-management operations         | `5. member is denied every project-management operation` |
| 6 | Correct team + wrong ID → non-revealing error           | `6. correct team with wrong ID and wrong team give the same non-revealing error` |
| 7 | Direct navigation/bypass is rejected server-side        | `7. a user outside the project cannot read or write it` |
| — | Positive control: assigned member can complete a task   | `8. a member can still complete a task assigned to them` |

## Defense in depth

- **API routes** (`/api/workspaces/[id]/...`) call `is_workspace_owner(_or_admin)`
  and return `403` for non-owners.
- **RLS** hides tasks from non-members and restricts writes to owners; members
  may only mark their own assigned task `done`.
- **Triggers** (`enforce_member_task_update`) reject any member change other than
  completing an assigned task.
- **RPCs** (`set_workspace_join_code`, `transfer_workspace_ownership`,
  `complete_owner_onboarding`, join-code reads) raise `not authorized` for
  non-owners.
