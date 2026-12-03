import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

type Params = { params: Promise<{ id: string }> };

/**
 * Explicit ownership grant: the current owner transfers ownership to another
 * active member. This (and creating the project) is the only way to become an
 * owner. There is no self-service path.
 */
export async function POST(request: Request, { params }: Params) {
  const { id: workspaceId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });

  const { data: isOwner, error: roleError } = await supabase.rpc('is_workspace_owner', {
    p_workspace: workspaceId,
  });
  if (roleError || !isOwner) {
    return NextResponse.json({ error: 'Only the project owner can transfer ownership.' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const memberId = (body as { memberId?: unknown } | null)?.memberId;
  if (typeof memberId !== 'string' || !memberId) {
    return NextResponse.json({ error: 'Choose a team member.' }, { status: 400 });
  }

  const { error } = await supabase.rpc('transfer_workspace_ownership', {
    p_workspace: workspaceId,
    p_member: memberId,
  });
  if (error) {
    return NextResponse.json(
      { error: 'Could not transfer ownership. The member must have an active account.' },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true });
}
