import type { TaskItem, TaskPriority, TaskSignal, TaskSource, TaskStatus, WorkspaceSettings } from '@/lib/types';

const TASK_STATUSES: readonly TaskStatus[] = ['backlog', 'todo', 'in-progress', 'review', 'done'];
const TASK_SIGNALS: readonly TaskSignal[] = ['none', 'urgent', 'bug', 'verified', 'ready'];
const TASK_PRIORITIES: readonly TaskPriority[] = ['P0', 'P1', 'P2', 'P3'];
const TASK_SOURCES: readonly TaskSource[] = ['manual', 'upload', 'ai'];

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSprintBucket(value: unknown): value is TaskItem['sprint'] {
  if (typeof value !== 'string') return false;
  if (value === 'unscheduled') return true;
  return /^sprint-\d+$/.test(value);
}

export function isTaskItem(value: unknown): value is TaskItem {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.key === 'string' &&
    typeof value.title === 'string' &&
    typeof value.description === 'string' &&
    TASK_STATUSES.includes(value.status as TaskStatus) &&
    TASK_SIGNALS.includes(value.signal as TaskSignal) &&
    isSprintBucket(value.sprint) &&
    typeof value.assigneeId === 'string' &&
    (value.estimatePts === null || typeof value.estimatePts === 'number') &&
    (value.priority === undefined || TASK_PRIORITIES.includes(value.priority as TaskPriority)) &&
    (value.dueDate === undefined || value.dueDate === null || typeof value.dueDate === 'string') &&
    (value.source === undefined || TASK_SOURCES.includes(value.source as TaskSource)) &&
    Array.isArray(value.checklist) &&
    value.checklist.every(
      (item) =>
        isRecord(item) &&
        typeof item.id === 'string' &&
        typeof item.text === 'string' &&
        typeof item.done === 'boolean'
    ) &&
    Array.isArray(value.comments) &&
    value.comments.every(
      (comment) =>
        isRecord(comment) &&
        typeof comment.id === 'string' &&
        typeof comment.authorId === 'string' &&
        typeof comment.authorName === 'string' &&
        typeof comment.authorInitials === 'string' &&
        typeof comment.timestamp === 'string' &&
        typeof comment.body === 'string'
    ) &&
    typeof value.commentCount === 'number'
  );
}

export function parseStoredTasks(raw: string | null): TaskItem[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isTaskItem);
  } catch {
    return [];
  }
}

export function sanitizeSettings(value: unknown): Partial<WorkspaceSettings> {
  if (!isRecord(value)) return {};
  const result: Partial<WorkspaceSettings> = {};
  if (value.sprintDurationWeeks === '1' || value.sprintDurationWeeks === '2' || value.sprintDurationWeeks === '3') {
    result.sprintDurationWeeks = value.sprintDurationWeeks;
  }
  if (typeof value.defaultCapacityPts === 'number' && Number.isFinite(value.defaultCapacityPts)) {
    result.defaultCapacityPts = value.defaultCapacityPts;
  }
  if (typeof value.requireEstimateBeforeCommit === 'boolean') {
    result.requireEstimateBeforeCommit = value.requireEstimateBeforeCommit;
  }
  if (typeof value.autoArchiveCompleted === 'boolean') result.autoArchiveCompleted = value.autoArchiveCompleted;
  if (typeof value.dailyStandupDigest === 'boolean') result.dailyStandupDigest = value.dailyStandupDigest;
  if (typeof value.urgentBlockerAlerts === 'boolean') result.urgentBlockerAlerts = value.urgentBlockerAlerts;
  if (typeof value.muteUnassignedBacklog === 'boolean') {
    result.muteUnassignedBacklog = value.muteUnassignedBacklog;
  }
  if (typeof value.sprint25Goal === 'string') result.sprint25Goal = value.sprint25Goal;
  if (typeof value.sprint25Started === 'boolean') result.sprint25Started = value.sprint25Started;
  if (typeof value.workspaceArchived === 'boolean') result.workspaceArchived = value.workspaceArchived;
  return result;
}

export function parseStoredSettings(raw: string | null): Partial<WorkspaceSettings> {
  if (!raw) return {};
  try {
    return sanitizeSettings(JSON.parse(raw));
  } catch {
    return {};
  }
}
