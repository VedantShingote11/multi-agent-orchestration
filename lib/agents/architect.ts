// ================================================================
// AgentForge — ArchitectAgent
// Expands ProjectPlan → full file tree with specs per file
// ================================================================
import { z } from 'zod';
import { SystemMessage, HumanMessage } from '@langchain/core/messages';
import { getLLM } from '../llm';
import type { AgentState, AgentEvent, FileSpec } from './types';

// Each file must have a full spec — GPT-4o cannot omit fields
const FileSpecSchema = z.object({
  path: z.string().describe('Relative file path from project root, e.g. "src/index.ts"'),
  description: z.string().describe('What this file does and why it exists'),
  dependencies: z
    .array(z.string())
    .describe('Other project files this file imports from (relative paths only, no node_modules)'),
  exports: z
    .array(z.string())
    .describe('Named or default exports this file provides'),
  language: z
    .enum(['typescript', 'javascript', 'json', 'markdown', 'html', 'css', 'yaml', 'env', 'other'])
    .describe('Programming language of this file'),
});

const ArchitectureSchema = z.object({
  files: z.array(FileSpecSchema).min(1).max(30),
  notes: z.string().describe('Any important architectural notes or conventions used'),
});

const SYSTEM_PROMPT = `You are ArchitectAgent in a multi-agent software development pipeline.

You receive a structured project plan and must design the COMPLETE file structure.
For every file that needs to exist, output a full FileSpec.

Rules:
- Include ALL files: source code, package.json, tsconfig.json, README.md, .env.example, etc.
- File paths are relative to the project root (no leading slash)
- dependencies array: ONLY list other files in THIS project (not node_modules imports)
- exports array: list what other files would import from this file
- Order files by dependency: files with no dependencies first
- Be minimal — do not create files unless truly needed
- Use TypeScript (.ts) unless user specified plain JavaScript
- Always include a README.md

Do NOT hallucinate file paths or exports that you won't actually generate.`;

export async function runArchitectAgent(
  state: AgentState,
  emit: (event: AgentEvent) => void
): Promise<Partial<AgentState>> {
  if (!state.plan) {
    return { status: 'error', errorMessage: 'ArchitectAgent: no plan found in state' };
  }

  emit({ type: 'agent_start', agent: 'architect', message: 'Designing project file structure...' });

  const llm = getLLM(0.1).withStructuredOutput(ArchitectureSchema, {
    name: 'architecture',
  });

  const planSummary = `
Project: ${state.plan.name}
Stack: ${state.plan.stack}
Description: ${state.plan.description}
Features:
${state.plan.features.map((f) => `  - ${f}`).join('\n')}
Install Commands: ${state.plan.installCommands.join(', ')}
Start Command: ${state.plan.startCommand}
  `.trim();

  emit({ type: 'agent_thought', agent: 'architect', thought: 'Mapping out file dependencies...' });

  let existingContext = '';
  if (state.generatedFiles && state.generatedFiles.length > 0) {
    existingContext = `
\n=== EXISTING FILE ARCHITECTURE ===
Here are the files that already exist in the project:
${state.generatedFiles.map((f) => `  - ${f.spec.path}: ${f.spec.description} [exports: ${f.spec.exports.join(', ')}]`).join('\n')}

Design/update the file architecture by extending the existing set. Keep unchanged files exactly as they are (same paths and specs) so we only modify/add files that are truly necessary for the new plan!`;
  }

  let result: { files: FileSpec[]; notes: string };
  try {
    result = await llm.invoke([
      new SystemMessage(SYSTEM_PROMPT),
      new HumanMessage(`Design the file architecture for this project:\n\n${planSummary}${existingContext}`),
    ]) as { files: FileSpec[]; notes: string };
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    emit({ type: 'agent_error', agent: 'architect', error });
    return { status: 'error', errorMessage: `ArchitectAgent failed: ${error}` };
  }

  emit({
    type: 'agent_thought',
    agent: 'architect',
    thought: `Planned ${result.files.length} files — ${result.notes.slice(0, 80)}`,
  });

  emit({
    type: 'agent_progress',
    agent: 'architect',
    message: `${result.files.length} files mapped`,
    progress: 100,
  });

  emit({ type: 'agent_done', agent: 'architect', summary: `${result.files.length} files planned` });

  return {
    architecture: result.files,
    status: 'running-terminal',
    currentFileIndex: 0,
  };
}
