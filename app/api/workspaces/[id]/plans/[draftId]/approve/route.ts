import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import type { Json } from '@/types/database';

type Params = { params: Promise<{ id: string; draftId: string }> };

export async function POST(request: Request, { params }: Params) {
  const { id: workspaceId, draftId } = await params;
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

  const tasks = (body as { tasks?: unknown } | null)?.tasks;
  if (!Array.isArray(tasks) || tasks.length === 0) {
    return NextResponse.json({ error: 'The plan needs at least one task.' }, { status: 400 });
  }

  const { data: draft, error: draftError } = await supabase
    .from('generated_plan_drafts')
    .select('id, workspace_id, status')
    .eq('id', draftId)
    .eq('workspace_id', workspaceId)
    .maybeSingle();

  if (draftError || !draft) {
    return NextResponse.json({ error: 'Plan not found.' }, { status: 404 });
  }

  const { data: count, error } = await supabase.rpc('approve_plan', {
    p_draft_id: draftId,
    p_tasks: tasks as Json,
  });

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes('not authorized')) {
      return NextResponse.json({ error: 'Only the project owner can approve a plan.' }, { status: 403 });
    }
    if (message.includes('not editable')) {
      return NextResponse.json({ error: 'This plan has already been handled.' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Could not create tasks from the plan.' }, { status: 400 });
  }

  return NextResponse.json({ created: count });
}
