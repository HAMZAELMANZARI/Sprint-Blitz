import type {
  ChecklistItem,
  SprintBucket,
  TaskComment,
  TaskItem,
  TaskPriority,
  TaskSignal,
  TaskSource,
  TaskStatus,
  TeamMember,
  WorkspaceSettings,
} from '@/lib/types';
import type {
  Database,
  MemberStatusDb,
  SprintStatusDb,
  TaskPriorityDb,
  TaskSignalDb,
  TaskSourceDb,
  TaskStatusDb,
} from '@/types/database';

type Tables = Database['public']['Tables'];

export type WorkspaceRow = Tables['workspaces']['Row'];
export type MemberRow = Tables['workspace_members']['Row'];
export type SprintRow = Tables['sprints']['Row'];
export type TaskRow = Tables['tasks']['Row'];
export type ChecklistRow = Tables['task_checklist_items']['Row'];
export type CommentRow = Tables['task_comments']['Row'];

export interface SprintInfo {
  id: string;
  sequence: number;
  name: string;
  status: SprintStatusDb;
  goal: string | null;
}

const STATUS_FROM_DB: Record<TaskStatusDb, TaskStatus> = {
  backlog: 'backlog',
  todo: 'todo',
  in_progress: 'in-progress',
  review: 'review',
  done: 'done',
};

const STATUS_TO_DB: Record<TaskStatus, TaskStatusDb> = {
  backlog: 'backlog',
  todo: 'todo',
  'in-progress': 'in_progress',
  review: 'review',
  done: 'done',
};

export function statusFromDb(status: TaskStatusDb): TaskStatus {
  return STATUS_FROM_DB[status] ?? 'backlog';
}

export function statusToDb(status: TaskStatus): TaskStatusDb {
  return STATUS_TO_DB[status] ?? 'backlog';
}

export function signalFromDb(signal: TaskSignalDb): TaskSignal {
  return signal;
}

export function signalToDb(signal: TaskSignal): TaskSignalDb {
  return signal;
}

export function priorityFromDb(priority: TaskPriorityDb): TaskPriority {
  return priority;
}

export function priorityToDb(priority: TaskPriority): TaskPriorityDb {
  return priority;
}

export function sourceFromDb(source: TaskSourceDb): TaskSource {
  return source;
}

export function bucketToSequence(bucket: SprintBucket): number | null {
  if (bucket === 'unscheduled') return null;
  const parsed = Number.parseInt(bucket.slice('sprint-'.length), 10);
  return Number.isFinite(parsed) ? parsed : null;
}

export function sequenceToBucket(sequence: number | null | undefined): SprintBucket {
  return sequence == null ? 'unscheduled' : `sprint-${sequence}`;
}

export function toTeamMember(row: MemberRow): TeamMember {
  return {
    id: row.id,
    initials: row.initials,
    name: row.display_name,
    role: row.job_title ?? '',
    capacityPts: row.capacity_pts,
    avatarVariant: row.avatar_variant === 'primary' ? 'primary' : 'secondary',
  };
}

export function toSprintInfo(row: SprintRow): SprintInfo {
  return {
    id: row.id,
    sequence: row.sequence,
    name: row.name,
    status: row.status,
    goal: row.goal,
  };
}

function formatTimestamp(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const diffMinutes = Math.round((Date.now() - then) / 60_000);
  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const hours = Math.round(diffMinutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export function toChecklistItem(row: ChecklistRow): ChecklistItem {
  return { id: row.id, text: row.text, done: row.done };
}

export function toTaskComment(row: CommentRow, membersById: Map<string, MemberRow>): TaskComment {
  const author = row.author_member_id ? membersById.get(row.author_member_id) : undefined;
  return {
    id: row.id,
    authorId: row.author_member_id ?? 'unassigned',
    authorName: author?.display_name ?? 'Unknown member',
    authorInitials: author?.initials ?? '—',
    timestamp: formatTimestamp(row.created_at),
    body: row.body,
  };
}

export interface TaskRelationMaps {
  sprintsById: Map<string, SprintInfo>;
  membersById: Map<string, MemberRow>;
  checklistByTask: Map<string, ChecklistRow[]>;
  commentsByTask: Map<string, CommentRow[]>;
}

export function toTaskItem(row: TaskRow, maps: TaskRelationMaps): TaskItem {
  const sprint = row.sprint_id ? maps.sprintsById.get(row.sprint_id) : undefined;
  const checklist = (maps.checklistByTask.get(row.id) ?? [])
    .slice()
    .sort((a, b) => a.position - b.position)
    .map(toChecklistItem);
  const commentRows = (maps.commentsByTask.get(row.id) ?? [])
    .slice()
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  const comments = commentRows.map((comment) => toTaskComment(comment, maps.membersById));

  return {
    id: row.id,
    key: row.task_key,
    title: row.title,
    description: row.description,
    status: statusFromDb(row.status),
    signal: signalFromDb(row.signal),
    sprint: sequenceToBucket(sprint?.sequence),
    assigneeId: row.assignee_member_id ?? 'unassigned',
    estimatePts: row.estimate_pts,
    priority: priorityFromDb(row.priority),
    dueDate: row.due_date,
    source: sourceFromDb(row.source),
    checklist,
    comments,
    commentCount: comments.length,
  };
}

export function toWorkspaceSettings(
  row: WorkspaceRow,
  sprint25: SprintInfo | undefined
): WorkspaceSettings {
  const weeks = String(row.sprint_duration_weeks);
  return {
    sprintDurationWeeks: weeks === '1' || weeks === '3' ? weeks : '2',
    defaultCapacityPts: row.default_capacity_pts,
    requireEstimateBeforeCommit: row.require_estimate_before_commit,
    autoArchiveCompleted: row.auto_archive_completed,
    dailyStandupDigest: row.daily_standup_digest,
    urgentBlockerAlerts: row.urgent_blocker_alerts,
    muteUnassignedBacklog: row.mute_unassigned_backlog,
    sprint25Goal: sprint25?.goal ?? '',
    sprint25Started: sprint25?.status === 'active' || sprint25?.status === 'completed',
    workspaceArchived: row.archived_at !== null,
  };
}

export function settingsPatchToWorkspace(
  patch: Partial<WorkspaceSettings>
): Tables['workspaces']['Update'] {
  const update: Tables['workspaces']['Update'] = {};
  if (patch.sprintDurationWeeks !== undefined) {
    update.sprint_duration_weeks = Number(patch.sprintDurationWeeks);
  }
  if (patch.defaultCapacityPts !== undefined) update.default_capacity_pts = patch.defaultCapacityPts;
  if (patch.requireEstimateBeforeCommit !== undefined) {
    update.require_estimate_before_commit = patch.requireEstimateBeforeCommit;
  }
  if (patch.autoArchiveCompleted !== undefined) update.auto_archive_completed = patch.autoArchiveCompleted;
  if (patch.dailyStandupDigest !== undefined) update.daily_standup_digest = patch.dailyStandupDigest;
  if (patch.urgentBlockerAlerts !== undefined) update.urgent_blocker_alerts = patch.urgentBlockerAlerts;
  if (patch.muteUnassignedBacklog !== undefined) {
    update.mute_unassigned_backlog = patch.muteUnassignedBacklog;
  }
  if (patch.workspaceArchived !== undefined) {
    update.archived_at = patch.workspaceArchived ? new Date().toISOString() : null;
  }
  return update;
}

export type MemberStatus = MemberStatusDb;
