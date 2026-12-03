import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

interface OwnerSetupResult {
  workspace_id?: string;
  join_code?: string;
  slug?: string;
  name?: string;
  description?: string | null;
}

interface ExistingMembership {
  id: string;
  workspace_id: string;
  workspaces:
    | { id: string; name: string; owner_id: string | null; setup_completed: boolean }
    | { id: string; name: string; owner_id: string | null; setup_completed: boolean }[]
    | null;
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  // Deliberately read only name/description. Ownership and role fields from the
  // client are ignored; ownership is derived from the authenticated user.
  const payload = body as { teamName?: unknown; description?: unknown } | null;
  const teamName = typeof payload?.teamName === 'string' ? payload.teamName.trim() : '';
  const description =
    typeof payload?.description === 'string' ? payload.description.trim().slice(0, 280) : '';

  if (teamName.length < 2 || teamName.length > 80) {
    return NextResponse.json({ error: 'Project name must be between 2 and 80 characters.' }, { status: 400 });
  }

  const { data: existingData, error: existingError } = await supabase
    .from('workspace_members')
    .select('id, workspace_id, workspaces!inner(id, name, owner_id, setup_completed)')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .maybeSingle();

  if (existingError) {
    return NextResponse.json({ error: 'Could not check your workspace.' }, { status: 500 });
  }

  if (existingData) {
    const existing = existingData as unknown as ExistingMembership;
    const workspace = Array.isArray(existing.workspaces) ? existing.workspaces[0] : existing.workspaces;
    const isOwner = Boolean(workspace && workspace.owner_id === user.id);

    // Resume an owner's own in-progress setup. Never grant ownership here.
    if (isOwner && workspace && !workspace.setup_completed) {
      const { data: code } = await supabase.rpc('get_workspace_join_code', {
        p_workspace: existing.workspace_id,
      });
      return NextResponse.json({
        workspaceId: existing.workspace_id,
        workspaceName: workspace.name,
        joinCode: code ?? null,
        resumed: true,
      });
    }

    return NextResponse.json(
      { error: 'You already belong to a project.', code: 'ALREADY_ONBOARDED' },
      { status: 409 }
    );
  }

  const { data, error } = await supabase.rpc('create_workspace_for_owner', {
    p_name: teamName,
    p_description: description || null,
  });
  if (error) {
    return NextResponse.json({ error: 'Could not create your project. Please try again.' }, { status: 500 });
  }

  const result = (data ?? {}) as OwnerSetupResult;
  if (!result.workspace_id) {
    return NextResponse.json({ error: 'Project creation returned no project.' }, { status: 500 });
  }

  return NextResponse.json({
    workspaceId: result.workspace_id,
    workspaceName: result.name ?? teamName,
    joinCode: result.join_code ?? null,
    description: result.description ?? description,
  });
}
