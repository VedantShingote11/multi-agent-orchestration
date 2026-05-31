// ================================================================
// AgentForge — FileWriterAgent (v2 — In-Memory)
// Simulates writing files to a virtual workspace and emits progress
// ================================================================
import type { AgentState, AgentEvent } from './types';

export async function runFileWriterAgent(
  state: AgentState,
  emit: (event: AgentEvent) => void
): Promise<Partial<AgentState>> {
  emit({ type: 'agent_start', agent: 'file-writer', message: 'Writing generated files to in-memory workspace...' });

  const total = state.generatedFiles.length;
  if (total === 0) {
    emit({ type: 'agent_done', agent: 'file-writer', summary: 'No files to write' });
    return {
      status: 'running-terminal',
    };
  }

  emit({
    type: 'agent_thought',
    agent: 'file-writer',
    thought: `Initializing virtual project container: /workspace/${state.projectName || 'project'}`,
  });

  // Small delay to simulate disk/memory writing and make the UI progress feel real and natural
  for (let i = 0; i < total; i++) {
    const file = state.generatedFiles[i];
    emit({ type: 'file_start', path: file.spec.path });
    
    // Simulate minor delay (50ms per file) for premium feel
    await new Promise((resolve) => setTimeout(resolve, 50));

    emit({
      type: 'file_created',
      path: file.spec.path,
      language: file.spec.language,
      content: file.content,
    });

    emit({
      type: 'agent_progress',
      agent: 'file-writer',
      message: `Saved ${file.spec.path} to memory`,
      progress: Math.round(((i + 1) / total) * 100),
    });
  }

  emit({
    type: 'agent_done',
    agent: 'file-writer',
    summary: `Successfully saved all ${total} files to session storage`,
  });

  emit({
    type: 'orchestration_done',
    projectPath: `/workspace/${state.projectName || 'project'}`,
    fileCount: state.generatedFiles.length,
  });

  return {
    projectPath: `/workspace/${state.projectName || 'project'}`,
    status: 'done',
  };
}
