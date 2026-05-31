// ================================================================
// AgentForge — Sessions API Route
// Handles listing sessions and creating a new session
// ================================================================
import { NextResponse } from 'next/server';
import { listSessions, saveSession, generateSessionId } from '../../../lib/db/session-store';

export async function GET() {
  try {
    const list = await listSessions();
    return NextResponse.json(list);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const prompt = body.prompt?.trim();
    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    const sessionId = generateSessionId();
    // Create initial session name based on prompt
    const words = prompt.split(' ');
    const sessionName = words.slice(0, 4).join(' ') + (words.length > 4 ? '...' : '');

    const session = await saveSession(sessionId, {
      prompt,
      name: sessionName,
      status: 'idle',
      events: [],
      files: [],
      terminalOutputLines: [],
    });

    return NextResponse.json(session);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
