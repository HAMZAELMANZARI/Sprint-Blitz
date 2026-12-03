import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireSupabaseEnv } from '@/lib/supabase/config';
import { isOnboardingTestMode, ONBOARDING_TEST_FIXTURE } from '@/lib/onboarding/test-mode';
import type { Database } from '@/types/database';

function anonClient(): SupabaseClient<Database> {
  const { url, anonKey } = requireSupabaseEnv();
  return createClient<Database>(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function ensureUser(
  admin: SupabaseClient<Database>,
  email: string,
  password: string
): Promise<string> {
  const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const found = list?.users?.find((entry) => entry.email?.toLowerCase() === email.toLowerCase());
  if (found) return found.id;

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) {
    throw new Error(`Could not create fixture user: ${error?.message ?? 'unknown error'}`);
  }
  return data.user.id;
}

async function membershipWorkspace(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<string | null> {
  const { data } = await supabase
    .from('workspace_members')
    .select('workspace_id')
    .eq('user_id', userId)
    .eq('status', 'active')
    .maybeSingle();
  return data?.workspace_id ?? null;
}

export async function POST() {
  if (!isOnboardingTestMode()) {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  }

  try {
    const admin = createAdminClient();

    await ensureUser(admin, ONBOARDING_TEST_FIXTURE.ownerEmail, ONBOARDING_TEST_FIXTURE.password);
    await ensureUser(admin, ONBOARDING_TEST_FIXTURE.memberEmail, ONBOARDING_TEST_FIXTURE.password);

    // --- Owner: create the project (owner_id is set server-side) ---
    const owner = anonClient();
    const { error: ownerSignIn } = await owner.auth.signInWithPassword({
      email: ONBOARDING_TEST_FIXTURE.ownerEmail,
      password: ONBOARDING_TEST_FIXTURE.password,
    });
    if (ownerSignIn) throw new Error(ownerSignIn.message);

    const { data: ownerUser } = await owner.auth.getUser();
    if (!ownerUser.user) throw new Error('Owner session missing.');

    let workspaceId = await membershipWorkspace(owner, ownerUser.user.id);
    if (!workspaceId) {
      const { data, error } = await owner.rpc('create_workspace_for_owner', {
        p_name: ONBOARDING_TEST_FIXTURE.teamName,
        p_description: 'Seeded project for onboarding acceptance tests.',
      });
      if (error) throw new Error(error.message);
      workspaceId = (data as { workspace_id?: string } | null)?.workspace_id ?? null;
    }
    if (!workspaceId) throw new Error('Fixture project could not be created.');

    // Deterministic, documented identifier + finish owner setup so the project is usable.
    const { error: codeError } = await owner.rpc('set_workspace_join_code', {
      p_workspace: workspaceId,
      p_code: ONBOARDING_TEST_FIXTURE.identifier,
    });
    if (codeError) throw new Error(codeError.message);

    await owner.rpc('complete_owner_onboarding', { p_workspace: workspaceId });

    // --- Member: join with the misleading "Owner" job title ---
    const member = anonClient();
    const { error: memberSignIn } = await member.auth.signInWithPassword({
      email: ONBOARDING_TEST_FIXTURE.memberEmail,
      password: ONBOARDING_TEST_FIXTURE.password,
    });
    if (memberSignIn) throw new Error(memberSignIn.message);

    const { data: memberUser } = await member.auth.getUser();
    if (!memberUser.user) throw new Error('Member session missing.');

    const memberWorkspace = await membershipWorkspace(member, memberUser.user.id);
    if (!memberWorkspace) {
      const { error } = await member.rpc('join_workspace_with_code', {
        p_workspace_name: ONBOARDING_TEST_FIXTURE.teamName,
        p_code: ONBOARDING_TEST_FIXTURE.identifier,
        p_job_title: ONBOARDING_TEST_FIXTURE.memberJobTitle,
      });
      if (error) throw new Error(error.message);
    }

    return NextResponse.json({
      enabled: true,
      seeded: true,
      workspaceId,
      teamName: ONBOARDING_TEST_FIXTURE.teamName,
      identifier: ONBOARDING_TEST_FIXTURE.identifier,
      ownerEmail: ONBOARDING_TEST_FIXTURE.ownerEmail,
      memberEmail: ONBOARDING_TEST_FIXTURE.memberEmail,
      password: ONBOARDING_TEST_FIXTURE.password,
      memberJobTitle: ONBOARDING_TEST_FIXTURE.memberJobTitle,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not seed test data.' },
      { status: 500 }
    );
  }
}
