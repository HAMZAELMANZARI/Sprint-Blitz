import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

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

  const workspaceId = (body as { workspaceId?: unknown } | null)?.workspaceId;
  if (typeof workspaceId !== 'string' || !workspaceId) {
    return NextResponse.json({ error: 'Workspace is required.' }, { status: 400 });
  }

  const { error } = await supabase.rpc('complete_owner_onboarding', { p_workspace: workspaceId });
  if (error) {
    return NextResponse.json({ error: 'Could not finish setup.' }, { status: 403 });
  }

  return NextResponse.json({ ok: true });
}
