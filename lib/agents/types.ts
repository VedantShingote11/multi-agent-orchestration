// ================================================================
// AgentForge — Shared Types for the Multi-Agent System
// ================================================================

// ---- Agent Names ------------------------------------------------
export type AgentName =
  | 'planner'
  | 'architect'
  | 'coder'
  | 'critic'
  | 'reviewer'
  | 'file-writer'
  | 'terminal'
  | 'orchestrator';

// ---- Agent Status -----------------------------------------------
export type AgentStatus = 'idle' | 'thinking' | 'done' | 'error' | 'retrying';

// ---- Project Plan (from PlannerAgent) --------------------------
export interface ProjectPlan {
  name: string;             // e.g. "todo-api"
  description: string;
  stack: string;            // e.g. "Express.js + TypeScript"
  features: string[];
  installCommands: string[]; // e.g. ["npm init -y", "npm install express"]
  startCommand: string;     // e.g. "node index.js"
}

// ---- File Spec (from ArchitectAgent) ---------------------------
export interface FileSpec {
  path: string;             // e.g. "src/index.ts"
  description: string;      // what this file does
  dependencies: string[];   // other files it imports from
  exports: string[];        // what it exports
  language: string;         // "typescript" | "javascript" | "json" | "markdown" etc.
}

// ---- Generated File --------------------------------------------
export interface GeneratedFile {
  spec: FileSpec;
  content: string;
  validated: boolean;
  retries: number;
  criticFeedback?: string;
}

// ---- SSE Event Protocol ----------------------------------------
export type AgentEvent =
  | { type: 'agent_start';    agent: AgentName; message: string }
  | { type: 'agent_progress'; agent: AgentName; message: string; progress: number }
  | { type: 'agent_thought';  agent: AgentName; thought: string }
  | { type: 'agent_done';     agent: AgentName; summary?: string }
  | { type: 'agent_error';    agent: AgentName; error: string }
  | { type: 'file_start';     path: string }
  | { type: 'file_created';   path: string; language: string; content: string }
  | { type: 'file_error';     path: string; error: string }
  | { type: 'hallucination_detected'; agent: AgentName; issue: string; retryCount: number }
  | { type: 'terminal_output'; line: string }
  | { type: 'awaiting_install_approval'; commands: string[] }
  | { type: 'user_chat_message'; message: string; timestamp?: string }
  | { type: 'orchestration_done'; projectPath: string; fileCount: number }
  | { type: 'orchestration_error'; error: string };

// ---- LangGraph State -------------------------------------------
export interface AgentState {
  // Input
  userPrompt: string;
  sessionId: string;

  // Planning
  plan: ProjectPlan | null;

  // Architecture
  architecture: FileSpec[] | null;

  // Code generation loop
  generatedFiles: GeneratedFile[];
  currentFileIndex: number;
  criticRetries: number;

  // Review
  reviewPassed: boolean;
  reviewIssues: string[];

  // Project output
  projectName: string;
  projectPath: string;
  terminalOutputLines: string[];

  // Streaming events (accumulated for replay)
  events: AgentEvent[];

  // Overall status
  status: 'idle' | 'planning' | 'architecting' | 'coding' | 'criticizing' | 'reviewing' | 'writing' | 'running-terminal' | 'awaiting-install-approval' | 'done' | 'error';
  errorMessage?: string;
}

// ---- Initial State Factory -------------------------------------
export function createInitialState(userPrompt: string): AgentState {
  return {
    userPrompt,
    sessionId: '',
    plan: null,
    architecture: null,
    generatedFiles: [],
    currentFileIndex: 0,
    criticRetries: 0,
    reviewPassed: false,
    reviewIssues: [],
    projectName: '',
    projectPath: '',
    terminalOutputLines: [],
    events: [],
    status: 'idle',
  };
}
