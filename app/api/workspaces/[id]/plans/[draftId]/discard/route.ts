import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

type Params = { params: Promise<{ id: string; draftId: string }> };

export async function POST(_request: Request, { params }: Params) {
  const { id: workspaceId, draftId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });

  const { data: draft, error: draftError } = await supabase
    .from('generated_plan_drafts')
    .select('id')
    .eq('id', draftId)
    .eq('workspace_id', workspaceId)
    .maybeSingle();

  if (draftError || !draft) {
    return NextResponse.json({ error: 'Plan not found.' }, { status: 404 });
  }

  const { error } = await supabase.rpc('discard_plan', { p_draft_id: draftId });
  if (error) {
    return NextResponse.json({ error: 'Could not discard the plan.' }, { status: 403 });
  }

  return NextResponse.json({ ok: true });
}
