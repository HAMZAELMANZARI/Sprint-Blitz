// End-to-end acceptance tests for onboarding, ownership, and job-title safety.
//
// These run against a live local Supabase instance treated as the source of
// truth. They exercise the same security-definer RPCs and RLS policies that the
// Next.js API routes call, so a pass here means the database itself refuses any
// privilege escalation — even if the UI or API layer were bypassed.
//
// Usage:
//   npm run test:e2e
// Requires NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and
// SUPABASE_SERVICE_ROLE_KEY (read from .env.local automatically).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const PASSWORD = 'SprintBlitz123!';
const here = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(here, '..');

function loadEnv() {
  const env = { ...process.env };
  try {
    const raw = readFileSync(resolve(projectRoot, '.env.local'), 'utf8');
    for (const line of raw.split('\n')) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
      if (!match) continue;
      const [, key, value] = match;
      env[key] = value.replace(/^['"]|['"]$/g, '');
    }
  } catch {
    // Fall back to the ambient environment.
  }
  return env;
}

const env = loadEnv();
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !anonKey || !serviceKey) {
  throw new Error(
    'Missing Supabase env. Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY.'
  );
}

const admin = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function anon() {
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const createdUserIds = [];
let workspaceId = null;

async function createUser(label) {
  const email = `e2e.${label}.${randomUUID()}@sprintblitz.dev`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
  });
  if (error) throw error;
  createdUserIds.push(data.user.id);
  return { id: data.user.id, email };
}

async function signIn(email) {
  const client = anon();
  const { error } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  if (error) throw error;
  return client;
}

function message(result) {
  return (result.error?.message ?? '').toLowerCase();
}

async function cleanup() {
  try {
    if (workspaceId) {
      await admin.from('workspaces').delete().eq('id', workspaceId);
    }
  } catch {
    // best effort
  }
  for (const id of createdUserIds) {
    try {
      await admin.auth.admin.deleteUser(id);
    } catch {
      // best effort
    }
  }
}

test('onboarding ownership and permission acceptance', async (t) => {
  t.after(cleanup);

  const owner = await createUser('owner');
  const member = await createUser('member');
  const ownerClient = await signIn(owner.email);
  const memberClient = await signIn(member.email);

  let teamName = null;
  let joinCode = null;
  let memberRowId = null;

  await t.test('1. creating a project makes the creator the owner (server-side)', async () => {
    teamName = `E2E Owned ${randomUUID().slice(0, 8)}`;
    const { data, error } = await ownerClient.rpc('create_workspace_for_owner', {
      p_name: teamName,
      p_description: 'Ownership acceptance test',
    });
    assert.equal(error, null, `create RPC failed: ${error?.message}`);
    assert.ok(data?.workspace_id, 'RPC must return a workspace id');
    workspaceId = data.workspace_id;

    const { data: row } = await admin
      .from('workspaces')
      .select('id, name, owner_id')
      .eq('id', workspaceId)
      .single();
    assert.equal(row.owner_id, owner.id, 'owner_id must equal the creator');
    assert.equal(row.name, teamName);

    const { data: isOwner } = await ownerClient.rpc('is_workspace_owner', {
      p_workspace: workspaceId,
    });
    assert.equal(isOwner, true);

    const { data: membership } = await admin
      .from('workspace_members')
      .select('id, access_role, user_id')
      .eq('workspace_id', workspaceId)
      .eq('user_id', owner.id)
      .single();
    assert.equal(membership.access_role, 'owner');

    const { data: codeRow } = await admin
      .from('workspace_join_codes')
      .select('code_display')
      .eq('workspace_id', workspaceId)
      .single();
    joinCode = codeRow.code_display;
    assert.ok(joinCode, 'a join code must exist');
  });

  await t.test('2. joining with the correct team name and ID creates a member', async () => {
    const { data, error } = await memberClient.rpc('join_workspace_with_code', {
      p_workspace_name: teamName,
      p_code: joinCode,
      p_job_title: 'Owner',
    });
    assert.equal(error, null, `join RPC failed: ${error?.message}`);
    assert.equal(data, workspaceId);

    const { data: membership } = await admin
      .from('workspace_members')
      .select('id, access_role, job_title, user_id')
      .eq('workspace_id', workspaceId)
      .eq('user_id', member.id)
      .single();
    memberRowId = membership.id;
    assert.equal(membership.access_role, 'member', 'joiners must always be members');
    assert.equal(membership.job_title, 'Owner', 'job title is stored verbatim, descriptively');

    const { data: isOwner } = await memberClient.rpc('is_workspace_owner', {
      p_workspace: workspaceId,
    });
    assert.equal(isOwner, false, 'a job title of "Owner" must not grant ownership');

    const { data: canAdmin } = await memberClient.rpc('is_workspace_owner_or_admin', {
      p_workspace: workspaceId,
    });
    assert.equal(canAdmin, false);
  });

  await t.test('3. member labelled "Owner" cannot edit task details or manage the team', async () => {
    const { data: assignedTask, error: insertError } = await ownerClient
      .from('tasks')
      .insert({
        workspace_id: workspaceId,
        task_key: 'E2E-1',
        title: 'Assigned task',
        status: 'todo',
        assignee_member_id: memberRowId,
      })
      .select('id, title')
      .single();
    assert.equal(insertError, null, insertError?.message);

    const edit = await memberClient
      .from('tasks')
      .update({ title: 'Hijacked title' })
      .eq('id', assignedTask.id)
      .select('id');
    assert.ok(edit.error || (edit.data ?? []).length === 0, 'member must not edit task title');

    const { data: taskRow } = await admin
      .from('tasks')
      .select('title')
      .eq('id', assignedTask.id)
      .single();
    assert.equal(taskRow.title, 'Assigned task', 'task title must be unchanged');

    const manage = await memberClient
      .from('workspace_members')
      .update({ access_role: 'owner' })
      .eq('id', memberRowId)
      .select('id');
    assert.ok(manage.error || (manage.data ?? []).length === 0, 'member must not change its own role');

    const { data: after } = await admin
      .from('workspace_members')
      .select('access_role')
      .eq('id', memberRowId)
      .single();
    assert.equal(after.access_role, 'member');
  });

  await t.test('4. member cannot complete an unassigned task', async () => {
    const { data: unassigned, error: insertError } = await ownerClient
      .from('tasks')
      .insert({
        workspace_id: workspaceId,
        task_key: 'E2E-2',
        title: 'Unassigned task',
        status: 'todo',
      })
      .select('id, status')
      .single();
    assert.equal(insertError, null, insertError?.message);

    const attempt = await memberClient
      .from('tasks')
      .update({ status: 'done' })
      .eq('id', unassigned.id)
      .select('id');
    assert.ok(attempt.error || (attempt.data ?? []).length === 0, 'update must be denied');

    const { data: row } = await admin
      .from('tasks')
      .select('status')
      .eq('id', unassigned.id)
      .single();
    assert.equal(row.status, 'todo', 'unassigned task must remain uncompleted');
  });

  await t.test('5. member is denied every project-management operation (API backers)', async () => {
    const calls = [
      memberClient.rpc('get_workspace_join_code', { p_workspace: workspaceId }),
      memberClient.rpc('rotate_workspace_join_code', { p_workspace: workspaceId }),
      memberClient.rpc('set_workspace_join_code', { p_workspace: workspaceId, p_code: 'HACKED1' }),
      memberClient.rpc('transfer_workspace_ownership', {
        p_workspace: workspaceId,
        p_member: memberRowId,
      }),
      memberClient.rpc('complete_owner_onboarding', { p_workspace: workspaceId }),
    ];
    const results = await Promise.all(calls);
    for (const result of results) {
      assert.ok(result.error, 'owner-only RPC must fail for a member');
      assert.match(message(result), /not authorized|not a member|permission/, result.error?.message);
    }

    const settingsUpdate = await memberClient
      .from('workspaces')
      .update({ name: 'Hijacked workspace' })
      .eq('id', workspaceId)
      .select('id');
    assert.ok(
      settingsUpdate.error || (settingsUpdate.data ?? []).length === 0,
      'member must not update workspace settings'
    );
  });

  await t.test('6. correct team with wrong ID and wrong team give the same non-revealing error', async () => {
    const wrongCodeUser = await createUser('wrong-code');
    const wrongNameUser = await createUser('wrong-name');
    const wrongCodeClient = await signIn(wrongCodeUser.email);
    const wrongNameClient = await signIn(wrongNameUser.email);

    const wrongCode = await wrongCodeClient.rpc('join_workspace_with_code', {
      p_workspace_name: teamName,
      p_code: 'NOTAREALCODE',
    });
    const wrongName = await wrongNameClient.rpc('join_workspace_with_code', {
      p_workspace_name: 'Definitely Not This Team',
      p_code: joinCode,
    });

    assert.ok(wrongCode.error, 'wrong identifier must be rejected');
    assert.ok(wrongName.error, 'wrong team name must be rejected');
    assert.equal(message(wrongCode), message(wrongName), 'errors must not reveal which field was wrong');
    assert.match(message(wrongCode), /invalid/);
    assert.ok(!message(wrongCode).includes(teamName.toLowerCase()), 'error must not echo the team name');
  });

  await t.test('7. a user outside the project cannot read or write it (RLS redirect boundary)', async () => {
    const outsiderUser = await createUser('outsider');
    const outsiderClient = await signIn(outsiderUser.email);

    const read = await outsiderClient.from('tasks').select('id').eq('workspace_id', workspaceId);
    assert.equal(read.error?.message ?? null, null);
    assert.equal((read.data ?? []).length, 0, 'RLS must hide tasks from non-members');

    const write = await outsiderClient.from('tasks').insert({
      workspace_id: workspaceId,
      task_key: 'E2E-9',
      title: 'Unauthorized insert',
    });
    assert.ok(write.error, 'non-member insert must be denied by RLS');

    // The old self-selected-role escalation surface must be gone.
    const escalate = await outsiderClient.rpc('set_onboarding_role', { p_role: 'owner' });
    assert.ok(escalate.error, 'set_onboarding_role must no longer exist');
  });

  await t.test('8. a member can still complete a task assigned to them (positive control)', async () => {
    const { data: task, error } = await ownerClient
      .from('tasks')
      .insert({
        workspace_id: workspaceId,
        task_key: 'E2E-3',
        title: 'Member own task',
        status: 'todo',
        assignee_member_id: memberRowId,
      })
      .select('id')
      .single();
    assert.equal(error, null, error?.message);

    const done = await memberClient
      .from('tasks')
      .update({ status: 'done' })
      .eq('id', task.id)
      .select('id');
    assert.equal(done.error, null, done.error?.message);
    assert.equal((done.data ?? []).length, 1, 'assigned member completion must be allowed');
  });
});
