'use client';

import { useState, useCallback, useRef } from 'react';
import type { AgentEvent, AgentName, AgentStatus } from '../../../lib/agents/types';

export interface AgentInfo {
  name: AgentName;
  label: string;
  emoji: string;
  status: AgentStatus;
  progress: number;
  thoughts: string[];
  summary?: string;
}

export interface FileInfo {
  path: string;
  language: string;
  status: 'pending' | 'generating' | 'done' | 'error';
  content?: string;
}

export interface StreamState {
  running: boolean;
  done: boolean;
  status: string;
  error: string | null;
  agents: AgentInfo[];
  files: FileInfo[];
  terminalLines: string[];
  projectPath: string | null;
  fileCount: number;
  totalFiles: number;
  hallucinationCount: number;
  installCommands: string[];
  events: AgentEvent[];
  userPrompt: string;
}

const DEFAULT_AGENTS: AgentInfo[] = [
  { name: 'planner',     label: 'Planner',      emoji: '🧠', status: 'idle', progress: 0, thoughts: [] },
  { name: 'architect',   label: 'Architect',    emoji: '🏗️', status: 'idle', progress: 0, thoughts: [] },
  { name: 'coder',       label: 'Coder',        emoji: '💻', status: 'idle', progress: 0, thoughts: [] },
  { name: 'critic',      label: 'Critic',       emoji: '🔍', status: 'idle', progress: 0, thoughts: [] },
  { name: 'reviewer',    label: 'Reviewer',     emoji: '✅', status: 'idle', progress: 0, thoughts: [] },
  { name: 'file-writer', label: 'File Writer',  emoji: '📝', status: 'idle', progress: 0, thoughts: [] },
  { name: 'terminal',    label: 'Terminal',     emoji: '⚡', status: 'idle', progress: 0, thoughts: [] },
];

export function useAgentStream() {
  const [state, setState] = useState<StreamState>({
    running: false,
    done: false,
    status: 'idle',
    error: null,
    agents: DEFAULT_AGENTS,
    files: [],
    terminalLines: [],
    projectPath: null,
    fileCount: 0,
    totalFiles: 0,
    hallucinationCount: 0,
    installCommands: [],
    events: [],
    userPrompt: '',
  });

  const abortRef = useRef<AbortController | null>(null);

  const updateAgent = useCallback(
    (name: AgentName, patch: Partial<AgentInfo>) => {
      setState((prev) => ({
        ...prev,
        agents: prev.agents.map((a) =>
          a.name === name ? { ...a, ...patch } : a
        ),
      }));
    },
    []
  );

  const start = useCallback(async (prompt: string, sessionId: string) => {
    // Reset state
    setState({
      running: true,
      done: false,
      status: 'planning',
      error: null,
      agents: DEFAULT_AGENTS.map((a) => ({ ...a })),
      files: [],
      terminalLines: [],
      projectPath: null,
      fileCount: 0,
      totalFiles: 0,
      hallucinationCount: 0,
      installCommands: [],
      events: [],
      userPrompt: prompt,
    });

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch('/api/agent/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, sessionId }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        throw new Error(`Server error: ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const jsonStr = line.slice(6).trim();
          if (!jsonStr) continue;

          try {
            const event: AgentEvent = JSON.parse(jsonStr);
            handleEvent(event);
          } catch {
            // Malformed JSON — skip
          }
        }
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      setState((prev) => ({
        ...prev,
        running: false,
        error: (err as Error).message,
      }));
    }

    setState((prev) => ({ ...prev, running: false }));

    function handleEvent(event: AgentEvent) {
      // Accumulate streaming events in state
      setState((prev) => ({
        ...prev,
        events: [...prev.events, event],
      }));

      switch (event.type) {
        case 'agent_start': {
          const statusMap: Record<string, string> = {
            planner: 'planning',
            architect: 'architecting',
            coder: 'coding',
            critic: 'criticizing',
            reviewer: 'reviewing',
            'file-writer': 'writing',
            terminal: 'running-terminal',
          };
          updateAgent(event.agent, {
            status: 'thinking',
            thoughts: [event.message],
            progress: 5,
          });
          setState((prev) => ({
            ...prev,
            status: statusMap[event.agent] || prev.status,
          }));
          break;
        }

        case 'agent_thought':
          setState((prev) => ({
            ...prev,
            agents: prev.agents.map((a) =>
              a.name === event.agent
                ? {
                    ...a,
                    thoughts: [...a.thoughts.slice(-4), event.thought],
                    status: 'thinking',
                  }
                : a
            ),
          }));
          break;

        case 'agent_progress':
          updateAgent(event.agent, {
            progress: event.progress,
            thoughts: [event.message],
          });
          break;

        case 'agent_done':
          updateAgent(event.agent, {
            status: 'done',
            progress: 100,
            summary: event.summary,
          });
          break;

        case 'agent_error':
          updateAgent(event.agent, {
            status: 'error',
            thoughts: [event.error],
          });
          break;

        case 'hallucination_detected':
          updateAgent(event.agent, { status: 'retrying' });
          setState((prev) => ({
            ...prev,
            hallucinationCount: prev.hallucinationCount + 1,
          }));
          break;

        case 'file_start':
          setState((prev) => {
            const exists = prev.files.find((f) => f.path === event.path);
            if (exists) {
              return {
                ...prev,
                files: prev.files.map((f) =>
                  f.path === event.path ? { ...f, status: 'generating' } : f
                ),
              };
            }
            return {
              ...prev,
              files: [...prev.files, { path: event.path, language: '', status: 'generating' }],
              totalFiles: prev.totalFiles + 1,
            };
          });
          break;

        case 'file_created':
          setState((prev) => ({
            ...prev,
            fileCount: prev.fileCount + 1,
            files: prev.files.map((f) =>
              f.path === event.path
                ? { ...f, status: 'done', language: event.language, content: event.content }
                : f
            ),
          }));
          break;

        case 'file_error':
          setState((prev) => ({
            ...prev,
            files: prev.files.map((f) =>
              f.path === event.path ? { ...f, status: 'error' } : f
            ),
          }));
          break;

        case 'terminal_output':
          setState((prev) => ({
            ...prev,
            terminalLines: [...prev.terminalLines.slice(-200), event.line],
          }));
          break;

        case 'user_chat_message':
          break;

        case 'awaiting_install_approval':
          setState((prev) => ({
            ...prev,
            status: 'awaiting-install-approval',
            installCommands: event.commands,
          }));
          break;

        case 'orchestration_done':
          setState((prev) => ({
            ...prev,
            done: true,
            running: false,
            status: 'done',
            projectPath: event.projectPath,
            fileCount: event.fileCount,
          }));
          break;

        case 'orchestration_error':
          setState((prev) => ({
            ...prev,
            running: false,
            status: 'error',
            error: event.error,
          }));
          break;
      }
    }
  }, [updateAgent]);

  // Replay a list of events to reconstruct the full stream state
  const replayEvents = useCallback((events: AgentEvent[], status: string, originalPrompt: string, errorMsg?: string) => {
    // Start with default agents and empty state
    let agentsState = DEFAULT_AGENTS.map((a) => ({
      ...a,
      status: (status === 'done' ? 'done' : status === 'error' ? 'done' : 'idle') as AgentStatus,
      progress: status === 'done' || status === 'error' ? 100 : 0,
    }));
    let filesList: FileInfo[] = [];
    let termLines: string[] = [];
    let fileCount = 0;
    let totalFiles = 0;
    let hallucinationCount = 0;

    events.forEach((event) => {
      switch (event.type) {
        case 'agent_start':
          agentsState = agentsState.map((a) =>
            a.name === event.agent ? { ...a, status: 'thinking' as AgentStatus, progress: 5, thoughts: [event.message] } : a
          );
          break;
        case 'agent_thought':
          agentsState = agentsState.map((a) =>
            a.name === event.agent ? { ...a, thoughts: [...a.thoughts.slice(-4), event.thought] } : a
          );
          break;
        case 'agent_progress':
          agentsState = agentsState.map((a) =>
            a.name === event.agent ? { ...a, progress: event.progress, thoughts: [event.message] } : a
          );
          break;
        case 'agent_done':
          agentsState = agentsState.map((a) =>
            a.name === event.agent ? { ...a, status: 'done' as AgentStatus, progress: 100, summary: event.summary } : a
          );
          break;
        case 'agent_error':
          agentsState = agentsState.map((a) =>
            a.name === event.agent ? { ...a, status: 'error' as AgentStatus, thoughts: [event.error] } : a
          );
          break;
        case 'hallucination_detected':
          agentsState = agentsState.map((a) =>
            a.name === event.agent ? { ...a, status: 'retrying' as AgentStatus } : a
          );
          hallucinationCount++;
          break;
        case 'file_start': {
          const exists = filesList.find((f) => f.path === event.path);
          if (!exists) {
            filesList.push({ path: event.path, language: '', status: 'generating' });
            totalFiles++;
          } else {
            filesList = filesList.map((f) =>
              f.path === event.path ? { ...f, status: 'generating' } : f
            );
          }
          break;
        }
        case 'file_created':
          filesList = filesList.map((f) =>
            f.path === event.path ? { ...f, status: 'done', language: event.language, content: event.content } : f
          );
          fileCount++;
          break;
        case 'file_error':
          filesList = filesList.map((f) =>
            f.path === event.path ? { ...f, status: 'error' } : f
          );
          break;
        case 'awaiting_install_approval':
          filesList = filesList.map((f) => f); // noop, but prevents compiling issue
          break;
        case 'user_chat_message':
          break;
        case 'terminal_output':
          termLines.push(event.line);
          break;
      }
    });

    // Cap terminal lines
    if (termLines.length > 200) {
      termLines = termLines.slice(-200);
    }

    setState({
      running: false,
      done: status === 'done' || status === 'error',
      status: status,
      error: errorMsg || (status === 'error' ? 'An orchestration error occurred.' : null),
      agents: agentsState,
      files: filesList,
      terminalLines: termLines,
      projectPath: '/workspace',
      fileCount,
      totalFiles,
      hallucinationCount,
      installCommands: [],
      events,
      userPrompt: originalPrompt || '',
    });
  }, []);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    setState((prev) => ({ ...prev, running: false }));
  }, []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setState({
      running: false,
      done: false,
      status: 'idle',
      error: null,
      agents: DEFAULT_AGENTS.map((a) => ({ ...a })),
      files: [],
      terminalLines: [],
      projectPath: null,
      fileCount: 0,
      totalFiles: 0,
      hallucinationCount: 0,
      installCommands: [],
      events: [],
      userPrompt: '',
    });
  }, []);

  return { state, start, stop, reset, replayEvents };
}
