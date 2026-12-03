export type NavView = 'active-sprint' | 'backlog' | 'roadmap' | 'team' | 'settings';

export type ViewMode = 'board' | 'list';

export type Language = 'en' | 'fr' | 'ar';

export type TaskStatus = 'backlog' | 'todo' | 'in-progress' | 'review' | 'done';

export type TaskSignal = 'none' | 'urgent' | 'bug' | 'verified' | 'ready';

export type TaskPriority = 'P0' | 'P1' | 'P2' | 'P3';

export type TaskSource = 'manual' | 'upload' | 'ai';

export type OnboardingRole = 'owner' | 'member';

export type WorkspaceRole = 'owner' | 'admin' | 'member' | 'viewer';

export type SprintBucket = `sprint-${number}` | 'unscheduled';

export type MemberId = string;

export interface TeamMember {
  id: string;
  initials: string;
  name: string;
  role: string;
  capacityPts: number;
  avatarVariant: 'primary' | 'secondary';
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface TaskComment {
  id: string;
  authorId: string;
  authorName: string;
  authorInitials: string;
  timestamp: string;
  body: string;
}

export interface TaskItem {
  id: string;
  key: string;
  title: string;
  description: string;
  status: TaskStatus;
  signal: TaskSignal;
  sprint: SprintBucket;
  assigneeId: MemberId;
  estimatePts: number | null;
  priority?: TaskPriority;
  dueDate?: string | null;
  source?: TaskSource;
  checklist: ChecklistItem[];
  comments: TaskComment[];
  commentCount: number;
}

export interface WorkspaceSettings {
  sprintDurationWeeks: '1' | '2' | '3';
  defaultCapacityPts: number;
  requireEstimateBeforeCommit: boolean;
  autoArchiveCompleted: boolean;
  dailyStandupDigest: boolean;
  urgentBlockerAlerts: boolean;
  muteUnassignedBacklog: boolean;
  sprint25Goal: string;
  sprint25Started: boolean;
  workspaceArchived: boolean;
}

export interface FilterState {
  search: string;
  signal: TaskSignal | 'all';
  assigneeId: MemberId | 'all';
}
