// ================================================================
// AgentForge — Session Install Approval Endpoint
// Handles approving or skipping the queued installation commands.
// ================================================================
import { NextResponse } from 'next/server';
import { getSession, saveSession } from '../../../../../lib/db/session-store';

export const dynamic = 'force-dynamic';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();
    const action = body.action?.trim();

    if (action !== 'approve' && action !== 'skip') {
      return NextResponse.json({ error: 'Valid action (approve or skip) is required' }, { status: 400 });
    }

    const session = await getSession(id);
    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    const statusMap = {
      approve: 'approved',
      skip: 'skipped',
    };

    const targetStatus = statusMap[action as 'approve' | 'skip'];

    // Update the session's install status and resume session
    await saveSession(id, {
      installStatus: targetStatus,
      status: targetStatus === 'approved' ? 'running-terminal' : 'done',
    });

    return NextResponse.json({
      success: true,
      installStatus: targetStatus,
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
