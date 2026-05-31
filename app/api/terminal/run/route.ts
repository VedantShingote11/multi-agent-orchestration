// ================================================================
// AgentForge — Terminal Run API Route
// Writes in-memory session files to a temp folder and executes local shell commands.
// Streams process stdout and stderr back in real time.
// ================================================================
import { NextResponse } from 'next/server';
import { getSession } from '../../../../lib/db/session-store';
import { promises as fs } from 'fs';
import path from 'path';
import { spawn } from 'child_process';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const command = body.command?.trim();
    const sessionId = body.sessionId?.trim();

    if (!command || !sessionId) {
      return NextResponse.json({ error: 'command and sessionId are required' }, { status: 400 });
    }

    // 1. Fetch files from session store
    const session = await getSession(sessionId);
    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    // 2. Resolve .temp/sessionId folder and write files to disk
    const tempDir = path.resolve(process.cwd(), '.temp', sessionId);
    await fs.mkdir(tempDir, { recursive: true });

    const files = session.files || [];
    for (const file of files) {
      const filePath = path.join(tempDir, file.spec.path);
      const fileDir = path.dirname(filePath);
      await fs.mkdir(fileDir, { recursive: true });
      await fs.writeFile(filePath, file.content, 'utf-8');
    }

    // 3. Prepare OS shell
    const isWindows = process.platform === 'win32';
    const shell = isWindows ? 'cmd.exe' : '/bin/sh';
    const args = isWindows ? ['/c', command] : ['-c', command];

    // 4. Create EventStream encoder
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      start(controller) {
        console.log(`💻 Executing terminal command in: ${tempDir} -> ${command}`);
        
        const proc = spawn(shell, args, {
          cwd: tempDir,
          env: {
            ...process.env,
            FORCE_COLOR: '1',
            NPM_CONFIG_PROGRESS: 'false',
          },
        });

        proc.stdout.on('data', (chunk) => {
          const text = chunk.toString();
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'stdout', text })}\n\n`));
        });

        proc.stderr.on('data', (chunk) => {
          const text = chunk.toString();
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'stderr', text })}\n\n`));
        });

        proc.on('close', (code) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'exit', code: code ?? 0 })}\n\n`));
          try {
            controller.close();
          } catch {
            // ignore
          }
        });

        proc.on('error', (err) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', text: err.message })}\n\n`));
          try {
            controller.close();
          } catch {
            // ignore
          }
        });

        // Terminate process if user aborted request
        req.signal.addEventListener('abort', () => {
          proc.kill();
        });
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
      },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
