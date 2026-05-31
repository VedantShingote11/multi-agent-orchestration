// ================================================================
// AgentForge — SSE Route Handler (v2)
// Streams agent events and persists the final session state to DB
// ================================================================
import type { AgentEvent } from '../../../../lib/agents/types';
import { saveSession, generateSessionId, getSession } from '../../../../lib/db/session-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request): Promise<Response> {
  let userPrompt: string;
  let sessionId: string;

  try {
    const body = await req.json();
    userPrompt = body.prompt?.trim();
    sessionId = body.sessionId?.trim() || generateSessionId();

    if (!userPrompt) {
      return new Response(JSON.stringify({ error: 'prompt is required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (!process.env.OPENAI_API_KEY) {
    const errorEvent: AgentEvent = {
      type: 'orchestration_error',
      error: 'OPENAI_API_KEY is not set. Please add it to .env.local',
    };
    const body = `data: ${JSON.stringify(errorEvent)}\n\n`;
    return new Response(body, {
      headers: sseHeaders(),
    });
  }

  const encoder = new TextEncoder();
  const events: AgentEvent[] = [];

  const stream = new ReadableStream({
    async start(controller) {
      function emit(event: AgentEvent) {
        try {
          events.push(event);
          const data = `data: ${JSON.stringify(event)}\n\n`;
          controller.enqueue(encoder.encode(data));
        } catch {
          // Controller may already be closed — ignore
        }
      }

      try {
        // Load existing session history to support multi-turn chats!
        const existingSession = await getSession(sessionId);
        const historyEvents: any[] = existingSession ? (existingSession.events || []) : [];

        // Push a visual user chat turn to the log if this session was already generated
        if (existingSession && historyEvents.length > 0) {
          historyEvents.push({
            type: 'user_chat_message',
            message: userPrompt,
            timestamp: new Date().toISOString()
          });
        }

        // Save initial state indicating we are planning
        await saveSession(sessionId, {
          status: 'planning',
          events: [...historyEvents, ...events],
        });

        // Dynamic import to avoid loading LangGraph at build time
        const { runOrchestrator } = await import('../../../../lib/orchestrator');
        const result = await runOrchestrator(userPrompt, sessionId, emit);

        // Save completed state to MongoDB / memory DB
        await saveSession(sessionId, {
          status: result.status || 'done',
          plan: result.plan,
          files: result.generatedFiles,
          terminalOutputLines: result.terminalOutputLines,
          events: [...historyEvents, ...events],
          name: result.plan?.name || undefined,
        });
      } catch (err) {
        const error = err instanceof Error ? err.message : String(err);
        emit({ type: 'orchestration_error', error });

        // Load history again to save error state safely
        const existingSession = await getSession(sessionId).catch(() => null);
        const historyEvents = existingSession ? (existingSession.events || []) : [];

        // Save error state
        await saveSession(sessionId, {
          status: 'error',
          errorMessage: error,
          events: [...historyEvents, ...events],
        });
      } finally {
        try {
          controller.close();
        } catch {
          // Already closed
        }
      }
    },
  });

  return new Response(stream, {
    headers: sseHeaders(),
  });
}

function sseHeaders(): HeadersInit {
  return {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'Connection': 'keep-alive',
    'X-Accel-Buffering': 'no',
    'Access-Control-Allow-Origin': '*',
  };
}
