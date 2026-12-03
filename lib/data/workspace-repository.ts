import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import type {
  SprintBucket,
  TaskItem,
  TeamMember,
  WorkspaceSettings,
} from '@/lib/types';
import {
  bucketToSequence,
  sequenceToBucket,
  settingsPatchToWorkspace,
  signalToDb,
  statusToDb,
  toSprintInfo,
  toTaskItem,
  toTeamMember,
  toWorkspaceSettings,
  type ChecklistRow,
  type CommentRow,
  type MemberRow,
  type SprintInfo,
  type SprintRow,
  type TaskRow,
  type WorkspaceRow,
} from '@/lib/mappers';

type Client = SupabaseClient<Database>;
type Tables = Database['public']['Tables'];
type TaskInsert = Tables['tasks']['Insert'];
type TaskUpdate = Tables['tasks']['Update'];
type ChecklistInsert = Tables['task_checklist_items']['Insert'];
type CommentInsert = Tables['task_comments']['Insert'];

export interface WorkspaceSnapshot {
  workspaceId: string;
  workspaceName: string;
  setupCompleted: boolean;
  taskKeyCounter: number;
  tasks: TaskItem[];
  members: TeamMember[];
  sprints: SprintInfo[];
  settings: WorkspaceSettings;
}

export interface Membership {
  workspaceId: string;
  memberId: string;
  role: Database['public']['Enums']['membership_role'];
  isOwner: boolean;
}

function fail(label: string, error: { message: string } | null): never {
  throw new Error(`${label}: ${error?.message ?? 'unknown error'}`);
}

export async function fetchWorkspaceSnapshot(
  supabase: Client,
  workspaceId: string
): Promise<WorkspaceSnapshot> {
  const [workspaceRes, membersRes, sprintsRes, tasksRes, checklistRes, commentsRes] =
    await Promise.all([
      supabase.from('workspaces').select('*').eq('id', workspaceId).single(),
      supabase.from('workspace_members').select('*').eq('workspace_id', workspaceId).order('created_at'),
      supabase.from('sprints').select('*').eq('workspace_id', workspaceId).order('sequence'),
      supabase
        .from('tasks')
        .select('*')
        .eq('workspace_id', workspaceId)
        .is('archived_at', null)
        .order('created_at', { ascending: false }),
      supabase.from('task_checklist_items').select('*').eq('workspace_id', workspaceId).order('position'),
      supabase.from('task_comments').select('*').eq('workspace_id', workspaceId).order('created_at'),
    ]);

  if (workspaceRes.error || !workspaceRes.data) fail('load workspace', workspaceRes.error);
  if (membersRes.error) fail('load members', membersRes.error);
  if (sprintsRes.error) fail('load sprints', sprintsRes.error);
  if (tasksRes.error) fail('load tasks', tasksRes.error);
  if (checklistRes.error) fail('load checklist', checklistRes.error);
  if (commentsRes.error) fail('load comments', commentsRes.error);

  const workspace = workspaceRes.data as WorkspaceRow;
  const memberRows = (membersRes.data ?? []) as MemberRow[];
  const sprintRows = (sprintsRes.data ?? []) as SprintRow[];
  const taskRows = (tasksRes.data ?? []) as TaskRow[];
  const checklistRows = (checklistRes.data ?? []) as ChecklistRow[];
  const commentRows = (commentsRes.data ?? []) as CommentRow[];

  const membersById = new Map(memberRows.map((member) => [member.id, member]));
  const sprints = sprintRows.map(toSprintInfo);
  const sprintsById = new Map(sprints.map((sprint) => [sprint.id, sprint]));
  const checklistByTask = new Map<string, ChecklistRow[]>();
  for (const row of checklistRows) {
    const list = checklistByTask.get(row.task_id) ?? [];
    list.push(row);
    checklistByTask.set(row.task_id, list);
  }
  const commentsByTask = new Map<string, CommentRow[]>();
  for (const row of commentRows) {
    const list = commentsByTask.get(row.task_id) ?? [];
    list.push(row);
    commentsByTask.set(row.task_id, list);
  }

  const tasks = taskRows.map((row) =>
    toTaskItem(row, { sprintsById, membersById, checklistByTask, commentsByTask })
  );
  const sprint25 = sprints.find((sprint) => sprint.sequence === 25);

  return {
    workspaceId,
    workspaceName: workspace.name,
    setupCompleted: workspace.setup_completed,
    taskKeyCounter: workspace.task_key_counter,
    tasks,
    members: memberRows.map(toTeamMember),
    sprints,
    settings: toWorkspaceSettings(workspace, sprint25),
  };
}

export async function findMembershipForUser(
  supabase: Client,
  userId: string
): Promise<Membership | null> {
  const { data, error } = await supabase
    .from('workspace_members')
    .select('id, workspace_id, access_role')
    .eq('user_id', userId)
    .eq('status', 'active')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) fail('load membership', error);
  if (!data) return null;

  const { data: workspace, error: workspaceError } = await supabase
    .from('workspaces')
    .select('owner_id')
    .eq('id', data.workspace_id)
    .maybeSingle();

  if (workspaceError) fail('load workspace owner', workspaceError);
  const isOwner = workspace?.owner_id === userId;

  return {
    workspaceId: data.workspace_id,
    memberId: data.id,
    role: isOwner ? 'owner' : 'member',
    isOwner,
  };
}

export async function createWorkspaceForUser(
  supabase: Client,
  userId: string
): Promise<Membership> {
  const slug = `sprint-blitz-${userId.slice(0, 8)}-${Math.random().toString(36).slice(2, 8)}`;
  const { data, error } = await supabase.rpc('create_workspace', {
    p_name: 'My Workspace',
    p_slug: slug,
  });

  if (error) fail('create workspace', error);

  const membership = await findMembershipForUser(supabase, userId);
  if (!membership) throw new Error('Workspace was created but membership could not be loaded.');
  return membership;
}

interface SeedSource {
  tasks: TaskItem[];
  settings: WorkspaceSettings;
  seedMembers: TeamMember[];
}

async function ensureSeedMembers(
  supabase: Client,
  workspaceId: string,
  seedMembers: TeamMember[]
): Promise<Map<string, string>> {
  const { data, error } = await supabase
    .from('workspace_members')
    .select('*')
    .eq('workspace_id', workspaceId);
  if (error) fail('load seed members', error);

  const existing = (data ?? []) as MemberRow[];
  const byInitials = new Map(existing.map((member) => [member.initials.toUpperCase(), member]));
  const seedIdToMemberId = new Map<string, string>();

  for (const seed of seedMembers) {
    let member = byInitials.get(seed.initials.toUpperCase());
    if (!member) {
      const { data: inserted, error: insertError } = await supabase
        .from('workspace_members')
        .insert({
          workspace_id: workspaceId,
          display_name: seed.name,
          initials: seed.initials,
          job_title: seed.role,
          capacity_pts: seed.capacityPts,
          avatar_variant: seed.avatarVariant,
          access_role: 'member',
          status: 'active',
        })
        .select('*')
        .single();
      if (insertError || !inserted) fail('insert seed member', insertError);
      member = inserted as MemberRow;
      byInitials.set(seed.initials.toUpperCase(), member);
    }
    seedIdToMemberId.set(seed.id, member.id);
  }

  return seedIdToMemberId;
}

async function ensureSprints(
  supabase: Client,
  workspaceId: string,
  sequences: number[],
  sprint25Goal: string
): Promise<Map<number, string>> {
  const { data, error } = await supabase
    .from('sprints')
    .select('*')
    .eq('workspace_id', workspaceId);
  if (error) fail('load seed sprints', error);

  const existing = (data ?? []) as SprintRow[];
  const bySequence = new Map(existing.map((sprint) => [sprint.sequence, sprint]));
  const sprintIdBySequence = new Map<number, string>();

  for (const sequence of sequences) {
    let sprint = bySequence.get(sequence);
    if (!sprint) {
      const { data: inserted, error: insertError } = await supabase
        .from('sprints')
        .insert({
          workspace_id: workspaceId,
          name: sequence === 24 ? 'Sprint 24: Core Updates' : `Sprint ${sequence}`,
          sequence,
          status: sequence === 24 ? 'active' : 'planned',
          goal: sequence === 25 ? sprint25Goal : null,
        })
        .select('*')
        .single();
      if (insertError || !inserted) fail('insert seed sprint', insertError);
      sprint = inserted as SprintRow;
      bySequence.set(sequence, sprint);
    }
    sprintIdBySequence.set(sequence, sprint.id);
  }

  return sprintIdBySequence;
}

async function insertSeedTasks(
  supabase: Client,
  workspaceId: string,
  tasks: TaskItem[],
  memberIdBySeedId: Map<string, string>,
  sprintIdBySequence: Map<number, string>
): Promise<void> {
  for (const task of tasks) {
    const sequence = bucketToSequence(task.sprint);
    const insert: TaskInsert = {
      workspace_id: workspaceId,
      task_key: task.key,
      title: task.title,
      description: task.description,
      status: statusToDb(task.status),
      signal: signalToDb(task.signal),
      sprint_id: sequence === null ? null : sprintIdBySequence.get(sequence) ?? null,
      assignee_member_id:
        task.assigneeId === 'unassigned'
          ? null
          : memberIdBySeedId.get(task.assigneeId) ?? null,
      estimate_pts: task.estimatePts,
      priority: task.priority ?? 'P2',
      due_date: task.dueDate ?? null,
      source: task.source ?? 'manual',
    };

    const { data: inserted, error } = await supabase
      .from('tasks')
      .insert(insert)
      .select('id')
      .single();
    if (error || !inserted) fail(`insert task ${task.key}`, error);

    const taskId = inserted.id;

    if (task.checklist.length > 0) {
      const rows: ChecklistInsert[] = task.checklist.map((item, index) => ({
        workspace_id: workspaceId,
        task_id: taskId,
        text: item.text,
        done: item.done,
        position: index,
      }));
      const { error: checklistError } = await supabase.from('task_checklist_items').insert(rows);
      if (checklistError) fail(`insert checklist for ${task.key}`, checklistError);
    }

    if (task.comments.length > 0) {
      const rows: CommentInsert[] = task.comments.map((comment) => ({
        workspace_id: workspaceId,
        task_id: taskId,
        author_member_id:
          comment.authorId === 'unassigned'
            ? null
            : memberIdBySeedId.get(comment.authorId) ?? null,
        body: comment.body,
      }));
      const { error: commentError } = await supabase.from('task_comments').insert(rows);
      if (commentError) fail(`insert comments for ${task.key}`, commentError);
    }
  }
}

export async function bootstrapWorkspaceData(
  supabase: Client,
  workspaceId: string,
  source: SeedSource
): Promise<void> {
  const memberIdBySeedId = await ensureSeedMembers(supabase, workspaceId, source.seedMembers);

  const sequences = new Set<number>([24, 25]);
  for (const task of source.tasks) {
    const sequence = bucketToSequence(task.sprint);
    if (sequence !== null) sequences.add(sequence);
  }

  const sprintIdBySequence = await ensureSprints(
    supabase,
    workspaceId,
    Array.from(sequences).sort((a, b) => a - b),
    source.settings.sprint25Goal
  );

  const { error: settingsError } = await supabase
    .from('workspaces')
    .update(settingsPatchToWorkspace(source.settings))
    .eq('id', workspaceId);
  if (settingsError) fail('update workspace settings', settingsError);

  await insertSeedTasks(supabase, workspaceId, source.tasks, memberIdBySeedId, sprintIdBySequence);
}

export async function replaceWorkspaceTasks(
  supabase: Client,
  workspaceId: string,
  source: SeedSource
): Promise<void> {
  const { error } = await supabase.from('tasks').delete().eq('workspace_id', workspaceId);
  if (error) fail('clear tasks', error);
  await bootstrapWorkspaceData(supabase, workspaceId, source);
}

export async function persistTaskUpdate(
  supabase: Client,
  taskId: string,
  patch: TaskUpdate
): Promise<void> {
  if (Object.keys(patch).length === 0) return;
  const { error } = await supabase.from('tasks').update(patch).eq('id', taskId);
  if (error) fail('update task', error);
}

export function taskPatchToDb(
  patch: Partial<TaskItem>,
  sprintIdForBucket: (bucket: SprintBucket) => string | null
): TaskUpdate {
  const update: TaskUpdate = {};
  if (patch.title !== undefined) update.title = patch.title;
  if (patch.description !== undefined) update.description = patch.description;
  if (patch.status !== undefined) update.status = statusToDb(patch.status);
  if (patch.signal !== undefined) update.signal = signalToDb(patch.signal);
  if (patch.estimatePts !== undefined) update.estimate_pts = patch.estimatePts;
  if (patch.priority !== undefined) update.priority = patch.priority;
  if (patch.dueDate !== undefined) update.due_date = patch.dueDate;
  if (patch.assigneeId !== undefined) {
    update.assignee_member_id = patch.assigneeId === 'unassigned' ? null : patch.assigneeId;
  }
  if (patch.sprint !== undefined) {
    update.sprint_id = sprintIdForBucket(patch.sprint);
  }
  return update;
}

export async function insertTaskRow(
  supabase: Client,
  row: TaskInsert
): Promise<string> {
  const { data, error } = await supabase.from('tasks').insert(row).select('id').single();
  if (error || !data) fail('create task', error);
  return data.id;
}

export async function persistChecklistItem(
  supabase: Client,
  itemId: string,
  patch: { done?: boolean; text?: string }
): Promise<void> {
  const { error } = await supabase.from('task_checklist_items').update(patch).eq('id', itemId);
  if (error) fail('update checklist item', error);
}

export async function insertChecklistRow(
  supabase: Client,
  row: ChecklistInsert
): Promise<string> {
  const { data, error } = await supabase
    .from('task_checklist_items')
    .insert(row)
    .select('id')
    .single();
  if (error || !data) fail('create checklist item', error);
  return data.id;
}

export async function insertCommentRow(
  supabase: Client,
  row: CommentInsert
): Promise<string> {
  const { data, error } = await supabase
    .from('task_comments')
    .insert(row)
    .select('id')
    .single();
  if (error || !data) fail('create comment', error);
  return data.id;
}

export async function persistWorkspaceSettings(
  supabase: Client,
  workspaceId: string,
  patch: Partial<WorkspaceSettings>
): Promise<void> {
  const update = settingsPatchToWorkspace(patch);
  if (Object.keys(update).length === 0) return;
  const { error } = await supabase.from('workspaces').update(update).eq('id', workspaceId);
  if (error) fail('update workspace settings', error);
}

export function sprintIdResolver(sprints: SprintInfo[]) {
  const bySequence = new Map(sprints.map((sprint) => [sprint.sequence, sprint.id]));
  return (bucket: SprintBucket): string | null => {
    const sequence = bucketToSequence(bucket);
    return sequence === null ? null : bySequence.get(sequence) ?? null;
  };
}

export function findSprint25(sprints: SprintInfo[]): SprintInfo | undefined {
  return sprints.find((sprint) => sprint.sequence === 25);
}

export function sprintBucketToSequence(bucket: SprintBucket): number | null {
  return bucketToSequence(bucket);
}

export function sequenceToSprintBucket(sequence: number | null): SprintBucket {
  return sequenceToBucket(sequence);
}
