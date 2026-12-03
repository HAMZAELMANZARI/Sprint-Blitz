import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

type Params = { params: Promise<{ id: string }> };

async function loadCode(rotate: boolean, id: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: NextResponse.json({ error: 'Please sign in.' }, { status: 401 }) };

  const { data, error } = rotate
    ? await supabase.rpc('rotate_workspace_join_code', { p_workspace: id })
    : await supabase.rpc('get_workspace_join_code', { p_workspace: id });

  if (error) {
    return { error: NextResponse.json({ error: 'Only the project owner can manage the team ID.' }, { status: 403 }) };
  }

  return { supabase, user, code: data };
}

export async function GET(_request: Request, { params }: Params) {
  const { id } = await params;
  const result = await loadCode(false, id);
  if ('error' in result) return result.error;
  return NextResponse.json({ code: result.code });
}

export async function POST(_request: Request, { params }: Params) {
  const { id } = await params;
  const result = await loadCode(true, id);
  if ('error' in result) return result.error;
  return NextResponse.json({ code: result.code });
}
