'use client';

import { AgentCard }    from './AgentCard';
import { FileTree }     from './FileTree';
import { TerminalPanel } from './TerminalPanel';
import type { StreamState } from './hooks/useAgentStream';

interface AgentDashboardProps {
  state: StreamState;
  onReset: () => void;
}

export function AgentDashboard({ state, onReset }: AgentDashboardProps) {
  const donePct = state.totalFiles > 0
    ? Math.round((state.fileCount / state.totalFiles) * 100)
    : 0;

  return (
    <div className="relative z-10 w-full max-w-[1400px] mx-auto px-4 pb-8 animate-[fadeUp_0.4s_ease-out_both]">

      {/* ── Top status bar ── */}
      <div className="flex items-center justify-between mb-6 px-1">
        <div className="flex items-center gap-3">
          {state.running && (
            <>
              <span className="w-2.5 h-2.5 rounded-full bg-violet-400 animate-pulse shadow-[0_0_8px_#8b5cf6]" />
              <span className="text-sm text-white/60 font-medium">Orchestrating agents...</span>
            </>
          )}
          {state.done && (
            <>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#10b981]" />
              <span className="text-sm text-emerald-300 font-medium">
                Project complete — {state.fileCount} files written
              </span>
            </>
          )}
          {state.error && (
            <>
              <span className="w-2.5 h-2.5 rounded-full bg-red-400 shadow-[0_0_8px_#ef4444]" />
              <span className="text-sm text-red-300 font-medium truncate max-w-sm">
                {state.error}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-4">
          {/* Hallucination counter */}
          {state.hallucinationCount > 0 && (
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/20 text-amber-300 text-xs font-semibold">
              🔍 {state.hallucinationCount} hallucination{state.hallucinationCount !== 1 ? 's' : ''} caught
            </div>
          )}

          {/* File progress */}
          {state.totalFiles > 0 && (
            <div className="flex items-center gap-2 text-xs text-white/40">
              <div className="w-24 h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500 transition-[width] duration-500"
                  style={{ width: `${donePct}%` }}
                />
              </div>
              <span>{state.fileCount}/{state.totalFiles} files</span>
            </div>
          )}

          {/* Reset button */}
          <button
            onClick={onReset}
            className="px-4 py-1.5 rounded-full text-xs border border-white/10 text-white/40 hover:border-white/30 hover:text-white/70 transition-all duration-200"
          >
            ← New Project
          </button>
        </div>
      </div>

      {/* ── Project path banner (when done) ── */}
      {state.done && state.projectPath && (
        <div className="mb-6 px-5 py-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 flex items-center gap-3 animate-[fadeUp_0.4s_ease-out_both]">
          <span className="text-2xl">🎉</span>
          <div>
            <div className="text-sm font-semibold text-emerald-300">Project Generated!</div>
            <div className="text-xs text-white/40 font-mono mt-0.5">{state.projectPath}</div>
          </div>
        </div>
      )}

      {/* ── Three-column layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr_320px] gap-4 items-start">

        {/* ── Left: Agent cards ── */}
        <div className="flex flex-col gap-3">
          <h2 className="text-[11px] font-semibold text-white/30 uppercase tracking-widest px-1 mb-1">
            Agents
          </h2>
          {state.agents.map((agent, i) => (
            <AgentCard key={agent.name} agent={agent} index={i} />
          ))}
        </div>

        {/* ── Center: File tree ── */}
        <div className="flex flex-col gap-3">
          <h2 className="text-[11px] font-semibold text-white/30 uppercase tracking-widest px-1 mb-1">
            Generated Files
          </h2>
          <div className="rounded-xl border border-white/8 bg-[#0d0d1a]/80 backdrop-blur-sm p-4 min-h-[480px]">
            <FileTree files={state.files} />
          </div>
        </div>

        {/* ── Right: Terminal ── */}
        <div className="flex flex-col gap-3">
          <h2 className="text-[11px] font-semibold text-white/30 uppercase tracking-widest px-1 mb-1">
            Terminal
          </h2>
          <div className="rounded-xl border border-white/8 bg-[#020208] backdrop-blur-sm min-h-[480px] max-h-[600px] overflow-hidden flex flex-col">
            <TerminalPanel lines={state.terminalLines} />
          </div>
        </div>
      </div>
    </div>
  );
}
