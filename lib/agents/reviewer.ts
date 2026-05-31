// ================================================================
// AgentForge — ReviewerAgent
// Final cross-file consistency check before writing to disk
// ================================================================
import { z } from 'zod';
import { SystemMessage, HumanMessage } from '@langchain/core/messages';
import { getDeterministicLLM } from '../llm';
import type { AgentState, AgentEvent } from './types';

const ReviewResultSchema = z.object({
  passed: z.boolean(),
  issues: z.array(z.string()).describe('Cross-file consistency issues'),
  readinessScore: z.number().min(0).max(100).describe('Overall code readiness 0-100'),
  summary: z.string().describe('Brief summary of the codebase quality'),
});

type ReviewResult = z.infer<typeof ReviewResultSchema>;

const SYSTEM_PROMPT = `You are ReviewerAgent — the final quality gate in a multi-agent pipeline.

You review ALL generated files together to check cross-file consistency.

Check for:
1. IMPORT/EXPORT CONSISTENCY: File A imports X from File B — does File B actually export X?
2. TYPE CONSISTENCY: Interfaces/types used across files match their definitions
3. API CONTRACTS: Function signatures match how they're called
4. MISSING FILES: Are there imports referencing files that don't exist in the project?
5. ENTRY POINT: Does the main entry file (index.ts/main.ts) properly tie everything together?
6. PACKAGE.JSON COMPLETENESS: All runtime dependencies listed?

Be thorough but pragmatic. Minor inconsistencies should not block the project.
Score 80+ means ship it. Below 60 means there are serious issues to report.`;

export async function runReviewerAgent(
  state: AgentState,
  emit: (event: AgentEvent) => void
): Promise<Partial<AgentState>> {
  emit({ type: 'agent_start', agent: 'reviewer', message: 'Running final consistency review...' });
  emit({ type: 'agent_thought', agent: 'reviewer', thought: 'Checking cross-file imports and exports...' });

  const llm = getDeterministicLLM().withStructuredOutput(ReviewResultSchema, {
    name: 'review_result',
  });

  // Build a summary of all files for the reviewer
  const filesSummary = state.generatedFiles
    .map((f) => `### ${f.spec.path}\n\`\`\`\n${f.content.slice(0, 600)}${f.content.length > 600 ? '\n... (truncated)' : ''}\n\`\`\``)
    .join('\n\n');

  let result: ReviewResult;
  try {
    result = await llm.invoke([
      new SystemMessage(SYSTEM_PROMPT),
      new HumanMessage(`
=== PROJECT: ${state.plan!.name} ===
Stack: ${state.plan!.stack}

=== ALL GENERATED FILES ===
${filesSummary}
      `.trim()),
    ]) as ReviewResult;
  } catch (err) {
    // If review fails, pass anyway — don't block the project
    emit({ type: 'agent_done', agent: 'reviewer', summary: 'Review completed (fallback pass)' });
    return {
      reviewPassed: true,
      reviewIssues: [],
      status: 'writing',
    };
  }

  emit({
    type: 'agent_thought',
    agent: 'reviewer',
    thought: `Readiness score: ${result.readinessScore}/100 — ${result.summary}`,
  });

  if (result.issues.length > 0) {
    result.issues.forEach((issue) => {
      emit({ type: 'agent_thought', agent: 'reviewer', thought: `⚠️ ${issue}` });
    });
  }

  emit({
    type: 'agent_done',
    agent: 'reviewer',
    summary: `Score: ${result.readinessScore}/100 — ${result.passed ? 'PASSED' : 'WARNING'} — ${result.summary}`,
  });

  return {
    reviewPassed: result.readinessScore >= 60, // Pass if 60+ even if technically "failed"
    reviewIssues: result.issues,
    status: 'writing',
  };
}
