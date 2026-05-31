// ================================================================
// AgentForge — PlannerAgent
// Parses user prompt → structured ProjectPlan via GPT-4o
// ================================================================
import { z } from 'zod';
import { SystemMessage, HumanMessage } from '@langchain/core/messages';
import { getCreativeLLM } from '../llm';
import type { AgentState, AgentEvent, ProjectPlan } from './types';

// Zod schema — GPT-4o MUST return this exact shape (hallucination guard)
const ProjectPlanSchema = z.object({
  name: z
    .string()
    .describe('Kebab-case project name, e.g. "todo-rest-api"')
    .regex(/^[a-z][a-z0-9-]*$/, 'Must be kebab-case'),
  description: z.string().describe('One paragraph description of the project'),
  stack: z.string().describe('Technology stack, e.g. "Express.js + TypeScript"'),
  features: z
    .array(z.string())
    .min(1)
    .max(10)
    .describe('List of core features to implement'),
  installCommands: z
    .array(z.string())
    .describe('Shell commands to install dependencies, in order'),
  startCommand: z.string().describe('Command to run the project'),
});

const SYSTEM_PROMPT = `You are PlannerAgent, the first step in a multi-agent software development pipeline.

Your ONLY job is to analyze the user's project request and produce a structured JSON project plan.
Be concise, practical, and realistic. Do not hallucinate features that weren't requested.
Stick strictly to the technologies the user asked for (or choose sensible defaults if unspecified).

Rules:
- Project name must be kebab-case (lowercase, dashes only)
- Install commands must be real, working shell commands for Windows/npm/npx
- Keep features to the essentials — do not over-engineer
- Stack should be specific (e.g. "Node.js + Express + TypeScript" not just "Node.js")`;

export async function runPlannerAgent(
  state: AgentState,
  emit: (event: AgentEvent) => void
): Promise<Partial<AgentState>> {
  emit({ type: 'agent_start', agent: 'planner', message: 'Analyzing your project request...' });

  const llm = getCreativeLLM().withStructuredOutput(ProjectPlanSchema, {
    name: 'project_plan',
  });

  emit({ type: 'agent_thought', agent: 'planner', thought: 'Understanding project scope and requirements...' });

  let existingFilesContext = '';
  if (state.generatedFiles && state.generatedFiles.length > 0) {
    existingFilesContext = `
\n=== EXISTING CODEBASE ===
This is an addition/modification to an EXISTING codebase. Here are the files that already exist in the workspace:
${state.generatedFiles.map((f) => `  - ${f.spec.path}: ${f.spec.description}`).join('\n')}

Adapt the project plan to incorporate the new requested change. Retain the existing architecture where possible, and list new features or dependencies accordingly.`;
  }

  let plan: ProjectPlan;
  try {
    plan = await llm.invoke([
      new SystemMessage(SYSTEM_PROMPT),
      new HumanMessage(`Create a project plan for this request:\n\n${state.userPrompt}${existingFilesContext}`),
    ]) as ProjectPlan;
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    emit({ type: 'agent_error', agent: 'planner', error });
    return { status: 'error', errorMessage: `PlannerAgent failed: ${error}` };
  }

  emit({ type: 'agent_thought', agent: 'planner', thought: `Project: "${plan.name}" using ${plan.stack}` });
  emit({ type: 'agent_progress', agent: 'planner', message: `Identified ${plan.features.length} features`, progress: 80 });
  emit({ type: 'agent_done', agent: 'planner', summary: `"${plan.name}" — ${plan.stack}` });

  return {
    plan,
    projectName: plan.name,
    status: 'architecting',
  };
}
