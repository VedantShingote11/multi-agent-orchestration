// ================================================================
// AgentForge — LangGraph Orchestrator (v1.3.x — chained API)
// ================================================================
import { Annotation, StateGraph, END, START } from '@langchain/langgraph';
import type { AgentEvent, GeneratedFile, FileSpec, ProjectPlan } from './agents/types';
import { createInitialState } from './agents/types';
import { runPlannerAgent }    from './agents/planner';
import { runArchitectAgent }  from './agents/architect';
import { runCoderAgent }      from './agents/coder';
import { runCriticAgent }     from './agents/critic';
import { runReviewerAgent }   from './agents/reviewer';
import { runFileWriterAgent } from './agents/file-writer';
import { runTerminalAgent }   from './agents/terminal';
import { getSession } from './db/session-store';

// ---- State annotation -----------------------------------------
const AgentStateAnnotation = Annotation.Root({
  userPrompt:          Annotation<string>({ reducer: (_, b) => b,    default: () => '' }),
  sessionId:           Annotation<string>({ reducer: (_, b) => b,    default: () => '' }),
  plan:                Annotation<ProjectPlan | null>({ reducer: (_, b) => b, default: () => null }),
  architecture:        Annotation<FileSpec[] | null>({ reducer: (_, b) => b, default: () => null }),
  generatedFiles:      Annotation<GeneratedFile[]>({ reducer: (_, b) => b, default: () => [] }),
  currentFileIndex:    Annotation<number>({ reducer: (_, b) => b,    default: () => 0 }),
  criticRetries:       Annotation<number>({ reducer: (_, b) => b,    default: () => 0 }),
  reviewPassed:        Annotation<boolean>({ reducer: (_, b) => b,   default: () => false }),
  reviewIssues:        Annotation<string[]>({ reducer: (_, b) => b,  default: () => [] }),
  projectName:         Annotation<string>({ reducer: (_, b) => b,    default: () => '' }),
  projectPath:         Annotation<string>({ reducer: (_, b) => b,    default: () => '' }),
  terminalOutputLines: Annotation<string[]>({ reducer: (_, b) => b,  default: () => [] }),
  events:              Annotation<AgentEvent[]>({ reducer: (_, b) => b, default: () => [] }),
  status: Annotation<
    'idle'|'planning'|'architecting'|'coding'|'criticizing'|'reviewing'|'writing'|'running-terminal'|'awaiting-install-approval'|'done'|'error'
  >({ reducer: (_, b) => b, default: () => 'idle' }),
  errorMessage: Annotation<string | undefined>({ reducer: (_, b) => b, default: () => undefined }),
});

type GraphState = typeof AgentStateAnnotation.State;

// ---- Build graph ----------------------------------------------
export function buildGraph(emit: (event: AgentEvent) => void) {
  // In LangGraph v1, addNode() returns a NEW typed graph each call.
  // We must chain every call so TypeScript knows all nodes exist.
  const compiled = new StateGraph(AgentStateAnnotation)
    .addNode('planner',     (s: GraphState) => runPlannerAgent(s, emit))
    .addNode('architect',   (s: GraphState) => runArchitectAgent(s, emit))
    .addNode('coder',       (s: GraphState) => runCoderAgent(s, emit))
    .addNode('critic',      (s: GraphState) => runCriticAgent(s, emit))
    .addNode('reviewer',    (s: GraphState) => runReviewerAgent(s, emit))
    .addNode('file-writer', (s: GraphState) => runFileWriterAgent(s, emit))
    .addNode('terminal',    (s: GraphState) => runTerminalAgent(s, emit))
    // ---- Edges ------------------------------------------------
    .addEdge(START,          'planner')
    .addEdge('planner',      'architect')
    .addEdge('architect',    'terminal')
    .addEdge('terminal',     'coder')
    .addEdge('coder',        'critic')
    // critic → conditional: retry coder | advance | error
    .addConditionalEdges('critic', (state: GraphState) => {
      if (state.status === 'error')     return '__end__';
      if (state.status === 'reviewing') return 'reviewer';
      return 'coder';
    })
    .addEdge('reviewer',     'file-writer')
    .addEdge('file-writer',  END)
    .compile();

  return compiled;
}

// ---- Main invoke -----------------------------------------------
export async function runOrchestrator(
  userPrompt: string,
  sessionId: string,
  emit: (event: AgentEvent) => void
): Promise<GraphState> {
  const compiled = buildGraph(emit);
  const state = createInitialState(userPrompt);
  state.sessionId = sessionId;

  try {
    const existingSession = await getSession(sessionId);
    if (existingSession) {
      if (existingSession.files && existingSession.files.length > 0) {
        state.generatedFiles = existingSession.files;
      }
      if (existingSession.name) {
        state.projectName = existingSession.name;
      }
      if (existingSession.terminalOutputLines && existingSession.terminalOutputLines.length > 0) {
        state.terminalOutputLines = existingSession.terminalOutputLines;
      }
    }
  } catch (e) {
    console.warn('⚠️ Failed to load existing session files for incremental execution:', e);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result   = await compiled.invoke(state as any, {
    recursionLimit: 100, // Safeguard for loop iterations over multiple files
  });
  return result as GraphState;
}
