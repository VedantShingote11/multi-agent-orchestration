// ================================================================
// AgentForge — CoderAgent
// Generates code for ONE file at a time (driven by currentFileIndex)
// ================================================================
import { SystemMessage, HumanMessage } from '@langchain/core/messages';
import { getLLM } from '../llm';
import type { AgentState, AgentEvent, GeneratedFile } from './types';

const SYSTEM_PROMPT = `You are CoderAgent in a multi-agent software development pipeline.

You generate the COMPLETE source code for a single file based on:
1. The project plan (what the project does)
2. The architecture (all files and their specs)
3. The specific file spec (what this file must do and export)
4. Optional critic feedback (what went wrong in a previous attempt)

Rules:
- Output ONLY the raw file content. No markdown code fences, no explanations.
- Follow the exact exports listed in the spec — do not add or remove exports
- Only import from files listed in this file's dependencies (plus node_modules)
- Write production-quality, well-commented code
- For package.json: include ALL required dependencies for the stack
- For tsconfig.json: use strict mode
- For README.md: include setup instructions and usage examples
- Do NOT use placeholder comments like "// TODO: implement this"
- Make the code actually work`;

function buildContextString(state: AgentState): string {
  const plan = state.plan!;
  const arch = state.architecture!;
  const fileSpec = arch[state.currentFileIndex];

  const allFileSummaries = arch
    .map((f) => `  ${f.path} — ${f.description} [exports: ${f.exports.join(', ') || 'none'}]`)
    .join('\n');

  const depDetails = fileSpec.dependencies
    .map((dep) => {
      const depSpec = arch.find((f) => f.path === dep);
      return depSpec
        ? `  ${dep}:\n    exports: ${depSpec.exports.join(', ')}\n    description: ${depSpec.description}`
        : `  ${dep}: (external dependency)`;
    })
    .join('\n');

  let context = `
=== PROJECT PLAN ===
Name: ${plan.name}
Stack: ${plan.stack}
Description: ${plan.description}
Features: ${plan.features.join(', ')}

=== FULL FILE ARCHITECTURE ===
${allFileSummaries}

=== YOUR TARGET FILE ===
Path: ${fileSpec.path}
Language: ${fileSpec.language}
Description: ${fileSpec.description}
Must export: ${fileSpec.exports.join(', ') || '(nothing)'}
Imports from (within project):
${depDetails || '  (no internal dependencies)'}
  `.trim();

  // If there's critic feedback from a previous attempt, include it
  const existingFile = state.generatedFiles.find((f) => f.spec.path === fileSpec.path);
  
  if (existingFile && existingFile.content) {
    context += `\n\n=== EXISTING CODE CONTENT OF THIS FILE ===\n${existingFile.content}\n\nThis file already exists in the workspace. Modify or rewrite this code to implement the new additions or changes. Make sure you keep any existing functions or logic intact unless the changes require modifying them!`;
  }

  if (existingFile?.criticFeedback) {
    context += `\n\n=== CRITIC FEEDBACK FROM PREVIOUS ATTEMPT ===\n${existingFile.criticFeedback}\n\nFix these issues in your new attempt.`;
  }

  return context;
}

export async function runCoderAgent(
  state: AgentState,
  emit: (event: AgentEvent) => void
): Promise<Partial<AgentState>> {
  const fileSpec = state.architecture![state.currentFileIndex];

  emit({ type: 'file_start', path: fileSpec.path });
  emit({
    type: 'agent_start',
    agent: 'coder',
    message: `Coding ${fileSpec.path}...`,
  });
  emit({
    type: 'agent_thought',
    agent: 'coder',
    thought: `Writing ${fileSpec.language} code for: ${fileSpec.description}`,
  });

  const llm = getLLM(0.2);
  const context = buildContextString(state);

  let content: string;
  try {
    const response = await llm.invoke([
      new SystemMessage(SYSTEM_PROMPT),
      new HumanMessage(context),
    ]);
    content = (response.content as string).trim();

    // Strip accidental markdown code fences if GPT-4o adds them
    content = stripCodeFences(content);
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    emit({ type: 'agent_error', agent: 'coder', error });
    return { status: 'error', errorMessage: `CoderAgent failed: ${error}` };
  }

  emit({
    type: 'agent_progress',
    agent: 'coder',
    message: `${fileSpec.path} written (${content.split('\n').length} lines)`,
    progress: Math.round(((state.currentFileIndex + 1) / state.architecture!.length) * 100),
  });

  // Upsert into generatedFiles
  const existingIndex = state.generatedFiles.findIndex((f) => f.spec.path === fileSpec.path);
  const newFile: GeneratedFile = {
    spec: fileSpec,
    content,
    validated: false,
    retries: existingIndex >= 0 ? state.generatedFiles[existingIndex].retries + 1 : 0,
  };

  const updatedFiles = [...state.generatedFiles];
  if (existingIndex >= 0) {
    updatedFiles[existingIndex] = newFile;
  } else {
    updatedFiles.push(newFile);
  }

  emit({ type: 'agent_done', agent: 'coder' });

  return {
    generatedFiles: updatedFiles,
    criticRetries: 0,
    status: 'criticizing',
  };
}

function stripCodeFences(content: string): string {
  // Remove ```language ... ``` wrappers
  const fenceRegex = /^```[\w]*\n([\s\S]*?)\n```$/m;
  const match = content.match(fenceRegex);
  if (match) return match[1].trim();

  // Remove ``` ... ``` without language
  const simpleFenceRegex = /^```\n([\s\S]*?)\n```$/m;
  const simpleMatch = content.match(simpleFenceRegex);
  if (simpleMatch) return simpleMatch[1].trim();

  return content;
}
