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

  // Only these three fields are read. Any client-supplied role/owner/permission
  // fields are ignored; the RPC always creates a plain "member".
  const payload = body as { teamName?: unknown; code?: unknown; jobTitle?: unknown } | null;
  const teamName = typeof payload?.teamName === 'string' ? payload.teamName.trim() : '';
  const code = typeof payload?.code === 'string' ? payload.code.trim() : '';
  const jobTitle =
    typeof payload?.jobTitle === 'string' ? payload.jobTitle.trim().slice(0, 80) : '';

  if (!teamName || !code) {
    return NextResponse.json({ error: 'Enter the team name and team ID.' }, { status: 400 });
  }

  const { data, error } = await supabase.rpc('join_workspace_with_code', {
    p_workspace_name: teamName,
    p_code: code,
    // Descriptive only. A job title of "Owner" does NOT grant owner access.
    p_job_title: jobTitle || null,
  });

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes('too many')) {
      return NextResponse.json({ error: 'Too many attempts. Try again later.' }, { status: 429 });
    }
    if (message.includes('already belongs')) {
      return NextResponse.json(
        { error: 'You already belong to a project. Ask an owner to remove you first.' },
        { status: 409 }
      );
    }
    // Non-revealing: never disclose whether the team exists or the ID was wrong.
    return NextResponse.json({ error: 'Invalid team name or team ID.' }, { status: 400 });
  }

  return NextResponse.json({ workspaceId: data });
}
