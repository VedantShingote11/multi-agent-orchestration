// ================================================================
// AgentForge — Session Download Route (ZIP creator)
// Fetches session files, packages them using JSZip, and returns as application/zip
// ================================================================
import { NextResponse } from 'next/server';
import { getSession } from '../../../../../lib/db/session-store';
import JSZip from 'jszip';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getSession(id);
    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    const files = session.files || [];
    if (files.length === 0) {
      return NextResponse.json({ error: 'No files generated yet in this session' }, { status: 400 });
    }

    const zip = new JSZip();

    // Add each file to the JSZip archive
    for (const file of files) {
      zip.file(file.spec.path, file.content);
    }

    // Generate zip binary as a standard ArrayBuffer
    const buffer = await zip.generateAsync({ type: 'arraybuffer' });

    // Format safe name
    const safeName = session.name
      ? session.name.toLowerCase().replace(/[^a-z0-9_-]+/g, '_')
      : 'agentforge_project';

    return new Response(buffer, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${safeName}.zip"`,
        'Cache-Control': 'no-cache',
      },
    });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
