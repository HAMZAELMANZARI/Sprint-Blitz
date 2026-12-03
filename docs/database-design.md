# Sprint Blitz — Database Design (Supabase / PostgreSQL)

Status: Draft for implementation
Decisions: multi-tenant SaaS · Supabase Auth · import existing localStorage edits · full integration

## 1. Why this design

The current app is client-only. `components/WorkspaceContext.tsx` keeps `TaskItem[]` and
`WorkspaceSettings` in React state and persists them to `localStorage` (`sb_tasks_v1`,
`sb_settings_v1`). `lib/seed-data.ts` supplies defaults.

We keep the existing TypeScript view models (`TaskItem`, `TeamMember`, `WorkspaceSettings`,
`computeSprintProgress`) unchanged and put a mapper + repository layer between them and
PostgreSQL. That way every component and the existing unit tests keep working, while the
database is normalized, multi-tenant, and row-level-secured.

We deliberately do **not** store a `TaskItem` JSON blob. Normalization gives referential
integrity, realtime comment/checklist sync, filtering/reporting, and per-workspace RLS.

## 2. Tenancy model

- A `workspaces` row is the tenant boundary.
- `workspace_members` links Supabase `auth.users` to a workspace with a role.
- Every content table carries `workspace_id` (directly or via its task) so RLS is a single
  predicate: "is the caller an active member of this workspace?"
- A user can belong to many workspaces (workspace switcher later).
- `workspace_members.user_id` is nullable so seed/demo placeholder members can exist without
  an auth account. A member becomes real when `user_id` is linked.

## 3. ER diagram

```mermaid
erDiagram
  auth_users ||--o{ profiles : "1:1"
  auth_users ||--o{ workspace_members : "may have"
  workspaces ||--o{ workspace_members : contains
  workspaces ||--o{ sprints : plans
  workspaces ||--o{ tasks : owns
  workspaces ||--o{ task_activity_log : audits
  workspaces ||--o{ task_attachments : stores
  sprints ||--o{ tasks : "groups (null = backlog)"
  workspace_members ||--o{ tasks : "assigned (null = unassigned)"
  tasks ||--o{ task_checklist_items : has
  tasks ||--o{ task_comments : has
  tasks ||--o{ task_activity_log : records
  tasks ||--o{ task_attachments : has
  workspace_members ||--o{ task_comments : authors
  workspace_members ||--o{ task_activity_log : acts
```

## 4. Enums

| Enum | Values | Notes |
|---|---|---|
| `task_status` | `backlog`, `todo`, `in_progress`, `review`, `done` | UI `'in-progress'` mapped to `in_progress` |
| `task_signal` | `none`, `urgent`, `bug`, `verified`, `ready` | |
| `sprint_status` | `planned`, `active`, `completed`, `archived` | Replaces `sprint25Started` |
| `membership_role` | `owner`, `admin`, `member`, `viewer` | |
| `member_status` | `active`, `invited`, `inactive` | |

## 5. Tables

### `profiles`
Mirror of `auth.users` for display data.

| Column | Type | Constraints |
|---|---|---|
| `id` | uuid | PK, FK → `auth.users(id)` on delete cascade |
| `display_name` | text | not null |
| `initials` | text | |
| `avatar_url` | text | |
| `created_at` / `updated_at` | timestamptz | default `now()` |

### `workspaces`
Replaces the workspace-level half of `WorkspaceSettings`.

| Column | Type | Constraints |
|---|---|---|
| `id` | uuid | PK default `gen_random_uuid()` |
| `name` | text | not null |
| `slug` | text | not null, unique |
| `default_capacity_pts` | int | not null default 40, `>= 0` |
| `sprint_duration_weeks` | smallint | not null default 2, in (1,2,3) |
| `require_estimate_before_commit` | boolean | not null default true |
| `auto_archive_completed` | boolean | not null default true |
| `daily_standup_digest` | boolean | not null default true |
| `urgent_blocker_alerts` | boolean | not null default true |
| `mute_unassigned_backlog` | boolean | not null default false |
| `task_key_counter` | bigint | not null default 100 (atomic `SB-n` source) |
| `archived_at` | timestamptz | null (replaces `workspaceArchived`) |
| `created_by` | uuid | FK → `auth.users(id)` on delete set null |
| `created_at` / `updated_at` | timestamptz | default `now()` |

### `workspace_members`
Replaces `TEAM_MEMBERS`.

| Column | Type | Constraints |
|---|---|---|
| `id` | uuid | PK default `gen_random_uuid()` |
| `workspace_id` | uuid | not null, FK → `workspaces` on delete cascade |
| `user_id` | uuid | null, FK → `auth.users` on delete set null |
| `display_name` | text | not null |
| `initials` | text | not null |
| `job_title` | text | |
| `access_role` | `membership_role` | not null default `member` |
| `capacity_pts` | int | not null default 0, `>= 0` |
| `avatar_url` | text | |
| `avatar_variant` | text | not null default `secondary` |
| `status` | `member_status` | not null default `active` |
| `created_at` / `updated_at` | timestamptz | default `now()` |

`unique(workspace_id, user_id)` where `user_id` is not null.

### `sprints`
Replaces the hardcoded `'sprint-24' | 'sprint-25' | 'unscheduled'` enum.

| Column | Type | Constraints |
|---|---|---|
| `id` | uuid | PK default `gen_random_uuid()` |
| `workspace_id` | uuid | not null, FK → `workspaces` on delete cascade |
| `name` | text | not null |
| `sequence` | int | not null |
| `goal` | text | null (replaces `sprint25Goal`) |
| `status` | `sprint_status` | not null default `planned` |
| `starts_on` / `ends_on` | date | null |
| `capacity_pts` | int | null (`>= 0`), per-sprint override |
| `started_at` / `completed_at` | timestamptz | null |
| `created_at` / `updated_at` | timestamptz | default `now()` |

`unique(workspace_id, sequence)`.

**Unscheduled/backlog is `tasks.sprint_id IS NULL`**, not a fake sprint row.

### `tasks`
Replaces scalar fields of `TaskItem`.

| Column | Type | Constraints |
|---|---|---|
| `id` | uuid | PK default `gen_random_uuid()` |
| `workspace_id` | uuid | not null, FK → `workspaces` on delete cascade |
| `sprint_id` | uuid | null, FK → `sprints` on delete set null |
| `task_key` | text | not null (e.g. `SB-101`) |
| `title` | text | not null |
| `description` | text | not null default '' |
| `status` | `task_status` | not null default `backlog` |
| `signal` | `task_signal` | not null default `none` |
| `assignee_member_id` | uuid | null, FK → `workspace_members` on delete set null |
| `estimate_pts` | int | null, `>= 0` |
| `position` | double precision | not null default 0 (drag/drop ordering) |
| `created_by` | uuid | FK → `auth.users` on delete set null |
| `archived_at` | timestamptz | null |
| `created_at` / `updated_at` | timestamptz | default `now()` |

`unique(workspace_id, task_key)`.

### `task_checklist_items`
Replaces `TaskItem.checklist[]`.

| Column | Type | Constraints |
|---|---|---|
| `id` | uuid | PK default `gen_random_uuid()` |
| `workspace_id` | uuid | not null, FK → `workspaces` on delete cascade (denormalized for RLS) |
| `task_id` | uuid | not null, FK → `tasks` on delete cascade |
| `text` | text | not null |
| `done` | boolean | not null default false |
| `position` | int | not null default 0 |
| `created_at` / `updated_at` | timestamptz | default `now()` |

A trigger forces `workspace_id` to equal the parent task's workspace.

### `task_comments`
Replaces `TaskItem.comments[]`. `commentCount` is derived, never stored.

| Column | Type | Constraints |
|---|---|---|
| `id` | uuid | PK default `gen_random_uuid()` |
| `workspace_id` | uuid | not null, FK → `workspaces` on delete cascade |
| `task_id` | uuid | not null, FK → `tasks` on delete cascade |
| `author_member_id` | uuid | null, FK → `workspace_members` on delete set null |
| `body` | text | not null |
| `edited` | boolean | not null default false |
| `created_at` / `updated_at` | timestamptz | default `now()` |

### `task_activity_log`
Audit trail for the "event timeline" feature.

| Column | Type | Constraints |
|---|---|---|
| `id` | uuid | PK default `gen_random_uuid()` |
| `workspace_id` | uuid | not null, FK → `workspaces` on delete cascade |
| `task_id` | uuid | null, FK → `tasks` on delete cascade |
| `actor_member_id` | uuid | null, FK → `workspace_members` on delete set null |
| `action` | text | not null |
| `from_value` / `to_value` | jsonb | null |
| `created_at` | timestamptz | not null default `now()` |

### `task_attachments` (optional)
Private Supabase Storage bucket `task-attachments`; served via signed URLs.

| Column | Type | Constraints |
|---|---|---|
| `id` | uuid | PK default `gen_random_uuid()` |
| `workspace_id` | uuid | not null, FK → `workspaces` on delete cascade |
| `task_id` | uuid | not null, FK → `tasks` on delete cascade |
| `storage_path` | text | not null |
| `file_name` | text | not null |
| `mime_type` | text | |
| `size_bytes` | bigint | `>= 0` |
| `uploaded_by` | uuid | FK → `auth.users` on delete set null |
| `created_at` | timestamptz | default `now()` |

## 6. Mapping: view model → database

| Current (`lib/types.ts`) | Supabase |
|---|---|
| `TEAM_MEMBERS[]` | `workspace_members` |
| `TaskItem.id` | `tasks.id` (uuid; repository maps) |
| `TaskItem.key` | `tasks.task_key` |
| `TaskItem.status` `'in-progress'` | `tasks.status` `in_progress` |
| `TaskItem.sprint` `'sprint-24'` | `tasks.sprint_id` → `sprints.sequence = 24` |
| `TaskItem.sprint` `'unscheduled'` | `tasks.sprint_id IS NULL` |
| `TaskItem.assigneeId` `'unassigned'` | `tasks.assignee_member_id IS NULL` |
| `TaskItem.checklist[]` | `task_checklist_items` |
| `TaskItem.comments[]` | `task_comments` |
| `TaskItem.commentCount` | `count(task_comments)` |
| `WorkspaceSettings` (flags/defaults) | `workspaces` columns |
| `WorkspaceSettings.sprint25Goal/sprint25Started` | `sprints.goal/status` |
| `theme`, `lang`, `viewMode`, `filters` | client-only (localStorage / later `user_preferences`) |

## 7. Security / RLS

Deny by default. `security definer` helpers avoid recursive RLS on `workspace_members`:

- `is_workspace_member(ws uuid)`: caller has an `active` membership.
- `has_workspace_role(ws uuid, roles membership_role[])`: caller role is in list.
- `current_member_id(ws uuid)`: caller's `workspace_members.id` (for comment authoring).

Policy summary:

| Table | SELECT | INSERT / UPDATE / DELETE |
|---|---|---|
| `profiles` | own row | own row (update) |
| `workspaces` | member | update/delete owner/admin; insert via `create_workspace()` RPC |
| `workspace_members` | member | owner/admin |
| `sprints` | member | member/admin |
| `tasks` | member | member/admin |
| `task_checklist_items` | member | member/admin |
| `task_comments` | member | member/admin insert; author or admin update/delete |
| `task_activity_log` | member | written by triggers only |
| `task_attachments` | member | member insert/delete, owner/admin cleanup |

Service-role key is **server-only** (`lib/supabase/admin.ts`), never imported into client code.

## 8. Functions / RPCs

- `next_task_key(ws uuid)` → `SB-n`; increments `workspaces.task_key_counter` atomically.
- `create_workspace(name text, slug text)` → creates workspace + owner membership for
  `auth.uid()` in one transaction (bootstraps tenancy safely despite RLS).
- `handle_new_user()` trigger on `auth.users` → creates `profiles` row.
- `touch_updated_at()` trigger on every table with `updated_at`.
- `set_child_workspace()` trigger on checklist/comments → forces `workspace_id` from task.

## 9. Indexes

- `workspaces(slug)` unique
- `workspace_members(workspace_id, user_id)` unique partial; `(workspace_id)`
- `sprints(workspace_id, sequence)` unique
- `tasks` unique `(workspace_id, task_key)`; `(workspace_id, sprint_id, status)`;
  `(workspace_id, assignee_member_id)`; `(workspace_id, updated_at desc)`
- `task_checklist_items(task_id)`
- `task_comments(task_id, created_at)`
- `task_activity_log(workspace_id, created_at desc)`
- `task_attachments(task_id)`

## 10. Migration / rollout plan

1. Apply `supabase/migrations/*_init.sql` and `*_rls.sql` to a fresh project.
2. Generate `types/database.ts` from the project (`supabase gen types typescript`).
3. Deploy clients + repository layer (view model preserved).
4. Add Supabase Auth (email/OAuth) and `create_workspace` bootstrap.
5. Server-render initial workspace data; replace localStorage hydration for tasks/settings.
6. Import existing `sb_tasks_v1` / `sb_settings_v1` per workspace (validated with the existing
   `isTaskItem` guard), then clear the old keys after success.
7. Enable realtime on `tasks`, `task_checklist_items`, `task_comments`.
8. Add RLS tests (cross-workspace denial, viewer read-only).
9. Keep `theme`/`lang` client-local.

## 11. Open implementation tasks

- [ ] Provision Supabase project (URL, anon key, service-role key, region).
- [ ] Run migrations + seed.
- [ ] Wire Auth UI and workspace bootstrap.
- [ ] Swap context hydration to repository reads; make mutations async with optimistic rollback.
- [ ] Realtime reconciliation.
- [ ] localStorage importer.
- [ ] RLS integration tests.
