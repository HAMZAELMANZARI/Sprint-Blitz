import type { TaskPriority, TaskStatus } from '@/lib/types';

export interface PlanTaskInput {
  title: string;
  description: string;
  assigneeHint: string;
  estimatePts: number | null;
  priority: TaskPriority;
  dueDate: string | null;
  status: TaskStatus;
}

export interface PlanMember {
  id: string;
  name: string;
  initials: string;
  capacityPts: number;
}

export interface DistributedPlanTask extends PlanTaskInput {
  assigneeMemberId: string | null;
  assignmentReason: string;
}

const MAX_PLAN_TASKS = 500;
const MAX_CONTENT_BYTES = 2 * 1024 * 1024;

const STATUS_VALUES: readonly TaskStatus[] = ['backlog', 'todo', 'in-progress', 'review', 'done'];
const PRIORITY_VALUES: readonly TaskPriority[] = ['P0', 'P1', 'P2', 'P3'];

const PRIORITY_ALIASES: Record<string, TaskPriority> = {
  p0: 'P0',
  p1: 'P1',
  p2: 'P2',
  p3: 'P3',
  urgent: 'P0',
  critical: 'P0',
  high: 'P1',
  medium: 'P2',
  normal: 'P2',
  low: 'P3',
};

const STATUS_ALIASES: Record<string, TaskStatus> = {
  backlog: 'backlog',
  todo: 'todo',
  'to do': 'todo',
  'in progress': 'in-progress',
  in_progress: 'in-progress',
  'in-progress': 'in-progress',
  progress: 'in-progress',
  review: 'review',
  'in review': 'review',
  done: 'done',
  complete: 'done',
  completed: 'done',
};

function normalizeHeader(value: string): string {
  return value.toLowerCase().replace(/[\s_-]+/g, '');
}

function parsePriority(value: string | undefined): TaskPriority {
  if (!value) return 'P2';
  const key = value.trim().toLowerCase();
  return PRIORITY_ALIASES[key] ?? 'P2';
}

function parseStatus(value: string | undefined): TaskStatus {
  if (!value) return 'todo';
  const key = value.trim().toLowerCase();
  return STATUS_ALIASES[key] ?? 'todo';
}

function parseEstimate(value: string | number | undefined, index: number): number | null {
  if (value === undefined || value === null || value === '') return null;
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric) || numeric < 0 || numeric > 100) {
    throw new Error(`Row ${index + 1}: estimate must be a number between 0 and 100.`);
  }
  return Math.round(numeric);
}

function parseDueDate(value: string | undefined, index: number): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    throw new Error(`Row ${index + 1}: due date must use YYYY-MM-DD.`);
  }
  const parsed = new Date(`${trimmed}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`Row ${index + 1}: due date is invalid.`);
  }
  return trimmed;
}

function buildTask(raw: Record<string, unknown>, index: number): PlanTaskInput {
  const title = String(raw.title ?? '').trim();
  if (!title) throw new Error(`Row ${index + 1}: title is required.`);
  if (title.length > 240) throw new Error(`Row ${index + 1}: title is too long.`);

  const description = String(raw.description ?? '').trim();
  if (description.length > 5000) throw new Error(`Row ${index + 1}: description is too long.`);

  const assigneeHint = String(raw.assigneeHint ?? raw.assignee ?? '').trim();

  return {
    title,
    description,
    assigneeHint,
    estimatePts: parseEstimate(raw.estimatePts as string | number | undefined, index),
    priority: parsePriority(raw.priority as string | undefined),
    dueDate: parseDueDate(raw.dueDate as string | undefined, index),
    status: parseStatus(raw.status as string | undefined),
  };
}

export function parseCsvRows(content: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < content.length; i += 1) {
    const char = content[i];
    if (inQuotes) {
      if (char === '"') {
        if (content[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (char === '\r') {
      // Skip CR; LF handles the row break.
    } else {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((entry) => entry.some((cell) => cell.trim() !== ''));
}

function parseCsv(content: string): PlanTaskInput[] {
  const rows = parseCsvRows(content);
  if (rows.length < 2) throw new Error('The CSV needs a header row and at least one task.');

  const headers = rows[0].map(normalizeHeader);
  const titleIndex = headers.findIndex((header) => header === 'title' || header === 'task');
  if (titleIndex === -1) throw new Error('The CSV must include a "title" column.');

  const headerIndex = (aliases: string[]) => headers.findIndex((header) => aliases.includes(header));
  const indexes = {
    title: titleIndex,
    description: headerIndex(['description', 'details', 'notes']),
    assignee: headerIndex(['assignee', 'assigneehint', 'owner', 'assignedto']),
    estimate: headerIndex(['estimate', 'estimatepts', 'points', 'storypoints']),
    priority: headerIndex(['priority', 'severity']),
    dueDate: headerIndex(['duedate', 'due', 'deadline']),
    status: headerIndex(['status', 'column']),
  };

  const tasks: PlanTaskInput[] = [];
  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i];
    const cell = (index: number) => (index >= 0 ? row[index]?.trim() ?? '' : '');
    tasks.push(
      buildTask(
        {
          title: cell(indexes.title),
          description: cell(indexes.description),
          assigneeHint: cell(indexes.assignee),
          estimatePts: cell(indexes.estimate) || undefined,
          priority: cell(indexes.priority) || undefined,
          dueDate: cell(indexes.dueDate) || undefined,
          status: cell(indexes.status) || undefined,
        },
        i
      )
    );
    if (tasks.length > MAX_PLAN_TASKS) {
      throw new Error(`A single plan can contain at most ${MAX_PLAN_TASKS} tasks.`);
    }
  }
  return tasks;
}

function parseJson(content: string): PlanTaskInput[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error('The JSON file could not be parsed.');
  }

  const list = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { tasks?: unknown }).tasks)
      ? (parsed as { tasks: unknown[] }).tasks
      : null;

  if (!list) throw new Error('JSON must be an array of tasks or an object with a "tasks" array.');
  if (list.length === 0) throw new Error('The plan does not contain any tasks.');
  if (list.length > MAX_PLAN_TASKS) {
    throw new Error(`A single plan can contain at most ${MAX_PLAN_TASKS} tasks.`);
  }

  return list.map((entry, index) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new Error(`Row ${index + 1}: each task must be an object.`);
    }
    const record = entry as Record<string, unknown>;
    return buildTask(
      {
        title: record.title ?? record.name,
        description: record.description ?? record.details,
        assigneeHint: record.assigneeHint ?? record.assignee ?? record.assignee_name ?? record.owner,
        estimatePts: record.estimatePts ?? record.estimate_pts ?? record.estimate ?? record.points,
        priority: record.priority ?? record.severity,
        dueDate: record.dueDate ?? record.due_date ?? record.deadline,
        status: record.status,
      },
      index
    );
  });
}

export function parsePlanContent(fileName: string, content: string): PlanTaskInput[] {
  if (content.length > MAX_CONTENT_BYTES) {
    throw new Error('The file must be 2 MB or smaller.');
  }
  const extension = fileName.trim().toLowerCase().split('.').pop();
  const isJson = extension === 'json' || content.trim().startsWith('[') || content.trim().startsWith('{');
  if (extension && extension !== 'csv' && extension !== 'json') {
    throw new Error('Upload a CSV or JSON file.');
  }
  return isJson ? parseJson(content) : parseCsv(content);
}

function normalizeLookup(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

interface MemberLookup {
  member: PlanMember;
  normalizedName: string;
  normalizedInitials: string;
  firstName: string;
}

function buildMemberIndex(members: PlanMember[]): MemberLookup[] {
  return members.map((member) => {
    const normalizedName = normalizeLookup(member.name);
    return {
      member,
      normalizedName,
      normalizedInitials: normalizeLookup(member.initials),
      firstName: normalizedName.split(' ')[0] ?? '',
    };
  });
}

function findMemberByHint(index: MemberLookup[], hint: string): PlanMember | null {
  const normalized = normalizeLookup(hint);
  if (!normalized) return null;

  const exact = index.find((entry) => entry.normalizedName === normalized);
  if (exact) return exact.member;

  const initials = index.filter((entry) => entry.normalizedInitials === normalized);
  if (initials.length === 1) return initials[0].member;

  const firstNames = index.filter((entry) => entry.firstName === normalized);
  if (firstNames.length === 1) return firstNames[0].member;

  const partial = index.filter((entry) => entry.normalizedName.includes(normalized));
  if (partial.length === 1) return partial[0].member;

  return null;
}

export function distributePlan(
  tasks: PlanTaskInput[],
  members: PlanMember[],
  defaultCapacityPts = 40
): DistributedPlanTask[] {
  if (members.length === 0) {
    return tasks.map((task) => ({
      ...task,
      estimatePts: task.estimatePts ?? 3,
      assigneeMemberId: null,
      assignmentReason: 'No team members available',
    }));
  }

  const index = buildMemberIndex(members);
  const loads = new Map<string, { points: number; tasks: number }>(
    members.map((member) => [member.id, { points: 0, tasks: 0 }])
  );
  const capacity = (member: PlanMember) => (member.capacityPts > 0 ? member.capacityPts : defaultCapacityPts);
  let roundRobin = 0;

  return tasks.map((task) => {
    const estimate = task.estimatePts ?? 3;
    const hint = task.assigneeHint.trim();
    let assigned: PlanMember | null = hint ? findMemberByHint(index, hint) : null;
    let reason = assigned ? `Matched assignee hint "${hint}"` : '';

    if (!assigned) {
      const ordered = members
        .map((member, order) => ({
          member,
          order,
          load: loads.get(member.id) ?? { points: 0, tasks: 0 },
        }))
        .sort((a, b) => {
          const ratioA = a.load.points / Math.max(capacity(a.member), 1);
          const ratioB = b.load.points / Math.max(capacity(b.member), 1);
          if (ratioA !== ratioB) return ratioA - ratioB;
          if (a.load.points !== b.load.points) return a.load.points - b.load.points;
          if (a.load.tasks !== b.load.tasks) return a.load.tasks - b.load.tasks;
          const rotationA = (a.order - roundRobin + members.length) % members.length;
          const rotationB = (b.order - roundRobin + members.length) % members.length;
          return rotationA - rotationB;
        });
      assigned = ordered[0]?.member ?? null;
      reason = hint ? `No unique match for "${hint}"; capacity-balanced` : 'Capacity-balanced round robin';
      roundRobin = (roundRobin + 1) % members.length;
    }

    if (assigned) {
      const current = loads.get(assigned.id) ?? { points: 0, tasks: 0 };
      loads.set(assigned.id, { points: current.points + estimate, tasks: current.tasks + 1 });
    }

    return {
      ...task,
      estimatePts: estimate,
      assigneeMemberId: assigned?.id ?? null,
      assignmentReason: reason,
    };
  });
}

export function normalizeTaskPriority(value: unknown): TaskPriority {
  if (typeof value !== 'string') return 'P2';
  return PRIORITY_VALUES.includes(value as TaskPriority) ? (value as TaskPriority) : parsePriority(value);
}

export function normalizeTaskStatus(value: unknown): TaskStatus {
  if (typeof value !== 'string') return 'todo';
  return STATUS_VALUES.includes(value as TaskStatus) ? (value as TaskStatus) : parseStatus(value);
}
