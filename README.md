![logo Sprint Blitz](/public/sprint.svg)


# Sprint Blitz — Capstone Project

Sprint Blitz is a collaborative Agile project-management application for planning sprints, organizing a backlog, tracking active work, and monitoring team workload. The system provides a responsive sprint board, task and checklist management, workspace roles, onboarding, team-member management, and optional cloud persistence through Supabase.

## Abstract

Sprint Blitz was developed to help software teams plan and execute work in a clear and organized environment. The application combines backlog grooming, sprint planning, task assignment, workload indicators, and an active-sprint board in a single workspace. It uses a Next.js and React interface and may operate with local browser storage or synchronize tenant data to a Supabase PostgreSQL backend. Supabase authentication, role-based access, row-level security, and normalized database migrations support secure multi-user collaboration.

## Project Objectives

- Provide a modern board and list interface for sprint task management.
- Separate backlog, planned sprint work, and active work.
- Allow team members to be assigned tasks and track estimated workload.
- Support checklists, comments, task signals, status changes, and filtering.
- Enable owners and administrators to manage workspace members and settings.
- Support owner and member onboarding, including join-code access.
- Preserve local usability while also providing a scalable Supabase backend.
- Apply authentication and authorization rules appropriate for shared workspaces.

## Core Features

### Sprint and Backlog Management

- Active-sprint board and backlog views.
- Board and list display modes.
- Sprint and roadmap planning.
- Task movement between backlog, to-do, in-progress, review, and done states.
- Sprint-goal and sprint-duration configuration.
- Task estimates, priority-like signals, assignees, and descriptions.

### Task Collaboration

- Detailed task drawer.
- Task checklists and progress indicators.
- Comments and activity-oriented task information.
- Task search and filtering.
- Urgent, bug, verified, and ready task signals.
- Task assignment and capacity awareness.

### Workspace and Team Management

- Supabase email/password authentication.
- Owner and member onboarding paths.
- Workspace creation and join codes.
- Workspace roles: owner, administrator, member, and viewer.
- Team member profiles, job titles, capacity points, and status.
- Workspace settings for sprint duration, alerts, capacity, and automatic archiving.

### Interface and Accessibility

- Responsive desktop and mobile layout.
- Light and dark themes.
- English, French, and Arabic language support.
- Focus mode and collapsible navigation.
- Loading, empty, feedback, and validation states.

## System Architecture

```text
Browser / React UI
        |
Next.js App Router and API routes
        |
Workspace repository / data mapping
        |
LocalStorage                 Supabase
    fallback                   Auth + PostgreSQL
                                  |
                            Row-level security
```

The application is organized around a React workspace context, repository-based data access, Next.js route handlers, and reusable UI components. When Supabase is configured, the workspace context synchronizes application state with PostgreSQL. When it is not configured, Sprint Blitz falls back to local demo data and browser storage.

## Technology Stack

| Area | Technology |
|---|---|
| Framework | Next.js 16, React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS 4 |
| UI Animation | Motion |
| Authentication | Supabase Auth |
| Database | Supabase PostgreSQL |
| Security | PostgreSQL RLS policies and server route validation |
| Icons | Lucide React |
| Testing | Node test runner and ESLint |
| Deployment | Standalone Next.js build |

## Database Design

The database uses a normalized multi-tenant model. The workspace is the primary tenant boundary; members, sprints, tasks, checklist items, comments, and attachments are associated with it. Supabase row-level security policies ensure that authenticated users may access only workspaces in which they are active members.

Primary entities include:

- `profiles`
- `workspaces`
- `workspace_members`
- `sprints`
- `tasks`
- `task_checklist_items`
- `task_comments`
- `task_activity_log`
- `task_attachments`

Database migrations are stored in `supabase/migrations/`. The detailed schema and entity relationships are documented in `docs/database-design.md`.

## Project Structure

```text
app/                 Next.js pages and API route handlers
components/          Sprint, backlog, team, settings, and onboarding UI
lib/                 Types, state logic, mappers, validation, and repositories
supabase/migrations/ PostgreSQL schema and security migrations
scripts/             Database administration and backfill scripts
tests/               End-to-end and onboarding acceptance tests
docs/                Database design and release documentation
```

## Installation and Setup

### Prerequisites

- Node.js 20 or later
- npm
- A Supabase project for authenticated or persisted deployments
- A Gemini API key only if AI features are enabled

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and provide the required values:

```bash
cp .env.example .env.local
```

Public browser configuration:

```env
NEXT_PUBLIC_SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="YOUR_ANON_KEY"
```

Server-only configuration:

```env
SUPABASE_SERVICE_ROLE_KEY="YOUR_SERVICE_ROLE_KEY"
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
ONBOARDING_TEST_MODE="false"
```

The Supabase service-role key must never be exposed to browser code or committed to source control.

### 3. Run Supabase migrations

Apply the SQL migrations in `supabase/migrations/` to the target Supabase project, in timestamp order.

### 4. Start the application

```bash
npm run dev
```

Open `http://localhost:3000` in a browser.

## Available Commands

```bash
npm run dev       # Start the development server
npm run build     # Create a production build
npm run start     # Run the production build
npm run lint      # Run ESLint checks
npm test          # Run unit tests
npm run test:e2e  # Run end-to-end tests
```

## Testing

The project includes unit tests for sprint planning and progress calculations, plus onboarding end-to-end coverage. Run the automated checks with:

```bash
npm test
npm run lint
npm run build
```

For Supabase onboarding tests, configure the Supabase environment variables and enable test mode only in a non-production test project.

## Security Considerations

- Authentication is handled by Supabase Auth.
- Workspace access is controlled through membership records and roles.
- Database operations use row-level security.
- Privileged administrative operations run only in server-side routes.
- The service-role key is treated as server-only secret information.
- Onboarding test mode is disabled by default and must not be enabled in production.

## Limitations

- AI integration and advanced reporting depend on external service configuration.
- The local-storage mode is intended for demonstration and does not provide cross-device synchronization.
- Realtime collaboration is dependent on Supabase configuration and network availability.
- Attachments and some advanced workflow features may require additional storage and policy configuration.

## Future Improvements

- Real-time multi-user updates and presence indicators.
- Rich task descriptions and file attachments.
- Sprint velocity and burn-down charts.
- Automated notifications and stand-up digests.
- Calendar due dates and notification scheduling.
- Expanded analytics and reporting exports.
- Mobile application support.
- Fine-grained custom permissions.

## Deployment

The application is configured for a standalone Next.js deployment. For Supabase-backed deployments, configure the public URL and anon key in the hosting environment and configure the service-role key only for server-side execution. Never include secret keys in public client bundles.

## Documentation

Additional documentation is available in:

- `docs/database-design.md` — database entities and migration decisions.
- `docs/onboarding-acceptance-tests.md` — onboarding test scenarios.
- `docs/runbooks/` — operational rollout and backfill procedures.
- `docs/release-notes-template.md` — release documentation template.

## License

No license has been specified for this project.
