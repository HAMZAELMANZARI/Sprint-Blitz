import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

type Params = { params: Promise<{ id: string; memberId: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const { id: workspaceId, memberId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });

  const { data: isOwner, error: roleError } = await supabase.rpc('is_workspace_owner', {
    p_workspace: workspaceId,
  });
  if (roleError || !isOwner) {
    return NextResponse.json({ error: 'Only the project owner can change job titles.' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const raw = (body as { jobTitle?: unknown } | null)?.jobTitle;
  const jobTitle = typeof raw === 'string' ? raw.trim().slice(0, 80) : null;

  // job_title is descriptive only and never affects permissions.
  const { error } = await supabase
    .from('workspace_members')
    .update({ job_title: jobTitle || null })
    .eq('id', memberId)
    .eq('workspace_id', workspaceId);

  if (error) {
    return NextResponse.json({ error: 'Could not update the job title.' }, { status: 400 });
  }

  return NextResponse.json({ ok: true, jobTitle: jobTitle || null });
}
