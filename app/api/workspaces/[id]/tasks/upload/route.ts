import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { parsePlanContent, distributePlan } from '@/lib/plan';
import type { Json } from '@/types/database';

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const { id: workspaceId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });

  const { data: canManage, error: roleError } = await supabase.rpc('is_workspace_owner_or_admin', {
    p_workspace: workspaceId,
  });
  if (roleError || !canManage) {
    return NextResponse.json({ error: 'Only the project owner can upload a plan.' }, { status: 403 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Upload a CSV or JSON file.' }, { status: 400 });
  }

  const file = form.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Upload a CSV or JSON file.' }, { status: 400 });
  }
  if (file.size > 2 * 1024 * 1024) {
    return NextResponse.json({ error: 'The file must be 2 MB or smaller.' }, { status: 400 });
  }

  let tasks;
  try {
    const content = await file.text();
    tasks = parsePlanContent(file.name, content);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Could not read the plan.' },
      { status: 400 }
    );
  }

  const { data: memberRows, error: membersError } = await supabase
    .from('workspace_members')
    .select('id, display_name, initials, capacity_pts')
    .eq('workspace_id', workspaceId)
    .eq('status', 'active')
    .order('created_at');

  if (membersError) {
    return NextResponse.json({ error: 'Could not load the team.' }, { status: 500 });
  }

  const distributed = distributePlan(
    tasks,
    (memberRows ?? []).map((row) => ({
      id: row.id,
      name: row.display_name,
      initials: row.initials,
      capacityPts: row.capacity_pts,
    }))
  );

  const { data: draft, error: insertError } = await supabase
    .from('generated_plan_drafts')
    .insert({
      workspace_id: workspaceId,
      created_by: user.id,
      source_type: 'upload',
      input_summary: {
        fileName: file.name,
        sizeBytes: file.size,
        taskCount: distributed.length,
      },
      draft: distributed as unknown as Json,
    })
    .select('id')
    .single();

  if (insertError || !draft) {
    return NextResponse.json({ error: 'Could not stage the uploaded plan.' }, { status: 500 });
  }

  return NextResponse.json({
    draftId: draft.id,
    fileName: file.name,
    taskCount: distributed.length,
    tasks: distributed,
  });
}
