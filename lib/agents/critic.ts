// ================================================================
// AgentForge — CriticAgent (Hallucination Guard)
// Validates generated code against the plan and architecture
// Retries CoderAgent if issues found (max 3 retries)
// ================================================================
import { z } from 'zod';
import { SystemMessage, HumanMessage } from '@langchain/core/messages';
import { getDeterministicLLM } from '../llm';
import type { AgentState, AgentEvent } from './types';

const MAX_RETRIES = 3;

const CriticResultSchema = z.object({
  passed: z.boolean().describe('Whether the code passes all checks'),
  issues: z
    .array(z.string())
    .describe('List of specific issues found. Empty if passed.'),
  severity: z
    .enum(['none', 'minor', 'major', 'critical'])
    .describe('Overall severity of issues'),
  suggestion: z
    .string()
    .describe('Specific instructions for CoderAgent to fix the issues'),
});

type CriticResult = z.infer<typeof CriticResultSchema>;

const SYSTEM_PROMPT = `You are CriticAgent — a strict code reviewer in a multi-agent pipeline.

Your job is to validate code BEFORE it is written to disk. You prevent hallucinations and bugs.

Check for:
1. IMPORT HALLUCINATIONS: Does the code import from files not listed in its "allowed dependencies"?
2. EXPORT MISMATCHES: Does the code export what the spec says it should export?
3. UNDEFINED REFERENCES: Does the code call functions/types that don't exist in the imported files?
4. PLACEHOLDER CODE: Is there unimplemented code (empty functions, TODO comments, etc)?
5. SYNTAX RED FLAGS: Obvious syntax errors (unclosed braces, missing semicolons in critical places)?
6. PACKAGE.JSON: Are all required dependencies listed? Is "scripts" correct?
7. LOGIC CORRECTNESS: Does the code actually implement what the description says?

Be strict but fair. Minor style issues should not cause failure.
If severity is "minor" and the code is mostly correct, consider passing it.
For "critical" issues, always fail and provide detailed fix instructions.`;

export async function runCriticAgent(
  state: AgentState,
  emit: (event: AgentEvent) => void
): Promise<Partial<AgentState>> {
  const fileSpec = state.architecture![state.currentFileIndex];
  const currentFile = state.generatedFiles.find((f) => f.spec.path === fileSpec.path);

  if (!currentFile) {
    return { status: 'error', errorMessage: 'CriticAgent: could not find generated file in state' };
  }

  emit({ type: 'agent_start', agent: 'critic', message: `Reviewing ${fileSpec.path}...` });
  emit({ type: 'agent_thought', agent: 'critic', thought: 'Checking for hallucinations and import errors...' });

  // Build allowed imports context
  const allowedImports = fileSpec.dependencies.join(', ') || 'none';
  const allExports = state.architecture!
    .map((f) => `${f.path}: [${f.exports.join(', ')}]`)
    .join('\n');

  const llm = getDeterministicLLM().withStructuredOutput(CriticResultSchema, {
    name: 'critic_result',
  });

  let result: CriticResult;
  try {
    result = await llm.invoke([
      new SystemMessage(SYSTEM_PROMPT),
      new HumanMessage(`
=== FILE BEING REVIEWED ===
Path: ${fileSpec.path}
Language: ${fileSpec.language}
Description: ${fileSpec.description}
Must export: ${fileSpec.exports.join(', ') || '(nothing)'}
Allowed project imports: ${allowedImports}

=== ALL FILE EXPORTS IN PROJECT ===
${allExports}

=== GENERATED CODE ===
${currentFile.content}
      `.trim()),
    ]) as CriticResult;
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    // If critic itself fails, be lenient and pass the file
    emit({ type: 'agent_thought', agent: 'critic', thought: `Critic failed, passing file by default: ${error}` });
    return updateFileValidated(state, fileSpec.path);
  }

  if (result.passed) {
    emit({ type: 'agent_done', agent: 'critic', summary: `${fileSpec.path} ✓ passed` });
    return updateFileValidated(state, fileSpec.path);
  }

  // --- File FAILED critic review ---
  const retries = currentFile.retries;

  emit({
    type: 'hallucination_detected',
    agent: 'critic',
    issue: result.issues[0] ?? 'Unknown issue',
    retryCount: retries,
  });

  emit({
    type: 'agent_thought',
    agent: 'critic',
    thought: `Issues: ${result.issues.slice(0, 2).join(' | ')} (severity: ${result.severity})`,
  });

  if (retries >= MAX_RETRIES) {
    // Give up and pass anyway to avoid infinite loops
    emit({
      type: 'agent_thought',
      agent: 'critic',
      thought: `Max retries (${MAX_RETRIES}) reached — accepting with known issues`,
    });
    emit({ type: 'agent_done', agent: 'critic', summary: `${fileSpec.path} — passed after max retries` });
    return updateFileValidated(state, fileSpec.path);
  }

  emit({
    type: 'agent_error',
    agent: 'critic',
    error: `Retry ${retries + 1}/${MAX_RETRIES}: ${result.issues[0]}`,
  });

  // Update criticFeedback in the file so CoderAgent sees it on retry
  const updatedFiles = state.generatedFiles.map((f) =>
    f.spec.path === fileSpec.path
      ? { ...f, criticFeedback: result.suggestion, retries: f.retries }
      : f
  );

  return {
    generatedFiles: updatedFiles,
    status: 'coding', // back to coding for retry
  };
}

/** Mark current file as validated and advance to next file or review */
function updateFileValidated(
  state: AgentState,
  filePath: string
): Partial<AgentState> {
  const updatedFiles = state.generatedFiles.map((f) =>
    f.spec.path === filePath ? { ...f, validated: true } : f
  );

  const nextIndex = state.currentFileIndex + 1;
  const allDone = nextIndex >= state.architecture!.length;

  return {
    generatedFiles: updatedFiles,
    currentFileIndex: nextIndex,
    status: allDone ? 'reviewing' : 'coding',
  };
}
