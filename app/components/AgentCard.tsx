// ================================================================
// AgentForge — AgentCard (v2 — theme-aware)
// Displays status, progress, and thoughts for a single AI agent.
// Supports both light and dark mode styling natively using explicit props.
// ================================================================
'use client';

import React from 'react';
import type { AgentInfo } from './hooks/useAgentStream';
import type { AgentStatus } from '../../lib/agents/types';

interface AgentCardProps {
  agent: AgentInfo;
  index: number;
  theme?: 'light' | 'dark';
}

const STATUS_LABELS: Record<AgentStatus, string> = {
  idle: 'Idle',
  thinking: 'Working...',
  done: 'Complete',
  error: 'Error',
  retrying: 'Retrying...',
};

const STATUS_DOT: Record<AgentStatus, string> = {
  idle:     'bg-slate-300 dark:bg-[#3a3a6a]',
  thinking: 'bg-purple-600 dark:bg-violet-500 shadow-[0_0_8px_rgba(139,92,246,0.5)] animate-pulse',
  done:     'bg-emerald-500 dark:bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.5)]',
  error:    'bg-rose-500 dark:bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]',
  retrying: 'bg-amber-500 dark:bg-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.5)] animate-pulse',
};

// Return styling class lists explicitly depending on the theme state to prevent media query caching
const getCardClasses = (status: AgentStatus, isDark: boolean) => {
  switch (status) {
    case 'idle':
      return isDark
        ? 'bg-[#0d0d1a]/80 border-slate-800 text-slate-100 hover:border-slate-700'
        : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300 hover:bg-slate-50/50 shadow-sm';
    case 'thinking':
      return isDark
        ? 'bg-[#0d0d1a]/80 border-violet-500/40 shadow-[0_0_20px_rgba(139,92,246,0.15)] text-slate-100'
        : 'bg-white border-purple-250 shadow-[0_0_15px_rgba(168,85,247,0.08)] text-slate-800';
    case 'done':
      return isDark
        ? 'bg-[#0d0d1a]/80 border-emerald-500/30 shadow-[0_0_16px_rgba(16,185,129,0.1)] text-slate-100'
        : 'bg-white border-emerald-250 shadow-[0_0_15px_rgba(16,185,129,0.06)] text-slate-800';
    case 'error':
      return isDark
        ? 'bg-[#0d0d1a]/80 border-red-500/30 shadow-[0_0_16px_rgba(244,63,94,0.15)] text-slate-100'
        : 'bg-white border-rose-250 shadow-[0_0_15px_rgba(244,63,94,0.06)] text-slate-850';
    case 'retrying':
      return isDark
        ? 'bg-[#0d0d1a]/80 border-amber-400/30 shadow-[0_0_16px_rgba(245,158,11,0.1)] text-slate-100'
        : 'bg-white border-amber-250 shadow-[0_0_15px_rgba(245,158,11,0.06)] text-slate-800';
  }
};

export function AgentCard({ agent, index, theme = 'dark' }: AgentCardProps) {
  const isActive = agent.status === 'thinking' || agent.status === 'retrying';
  const isDone   = agent.status === 'done';
  const isError  = agent.status === 'error';
  const isDark = theme === 'dark';

  return (
    <div
      className={`
        relative overflow-hidden rounded-xl border backdrop-blur-sm p-4 flex flex-col gap-3.5
        transition-all duration-300 animate-[fadeUp_0.5s_ease-out_both]
        ${getCardClasses(agent.status, isDark)}
      `}
      style={{ animationDelay: `${index * 50}ms` }}
    >
      {/* ---- Header ---- */}
      <div className="flex items-center gap-3">
        {/* Avatar with pulse ring */}
        <div className="relative flex-shrink-0">
          <div
            className={`
              w-10 h-10 rounded-lg flex items-center justify-center text-xl border
              ${isDark 
                ? 'bg-slate-900/60 border-slate-800 text-white' 
                : 'bg-slate-50 border-slate-100 text-slate-800 shadow-sm'
              }
              ${isActive ? 'shadow-[0_0_12px_rgba(139,92,246,0.3)]' : ''}
            `}
          >
            {agent.emoji}
          </div>
          {isActive && (
            <span className="absolute inset-0 rounded-lg border border-purple-400 dark:border-violet-400 animate-ping opacity-60" />
          )}
        </div>

        {/* Name + status */}
        <div className="flex-1 min-w-0">
          <div className={`font-semibold text-sm leading-tight ${isDark ? 'text-slate-100' : 'text-slate-850'}`}>
            {agent.label}
          </div>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${STATUS_DOT[agent.status]}`} />
            <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {STATUS_LABELS[agent.status]}
            </span>
          </div>
        </div>

        {/* Right badge */}
        <div className="flex-shrink-0">
          {isDone && (
            <span className="text-emerald-500 dark:text-emerald-400 text-base font-bold">✓</span>
          )}
          {isError && (
            <span className="text-rose-500 dark:text-red-400 text-base font-bold">✗</span>
          )}
          {agent.status === 'retrying' && (
            <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-amber-400/10 text-amber-600 dark:text-amber-300 border border-amber-400/25 uppercase tracking-widest">
              retry
            </span>
          )}
        </div>
      </div>

      {/* ---- Progress bar ---- */}
      {(isActive || isDone) && (
        <div className={`h-1 rounded-full overflow-hidden ${isDark ? 'bg-slate-900' : 'bg-slate-100'}`}>
          <div
            className={`h-full rounded-full bg-gradient-to-r ${
              isDark 
                ? 'from-cyan-400 via-violet-500 to-pink-500' 
                : 'from-blue-500 via-indigo-500 to-purple-500'
            } bg-[length:200%_100%] animate-[shimmer_2s_linear_infinite] transition-[width] duration-500`}
            style={{ width: `${agent.progress}%` }}
          />
        </div>
      )}

      {/* ---- Latest thought ---- */}
      {agent.thoughts.length > 0 && (
        <p className={`text-xs font-mono leading-relaxed truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          {agent.thoughts[agent.thoughts.length - 1]}
        </p>
      )}

      {/* ---- Done summary ---- */}
      {isDone && agent.summary && (
        <p className={`text-[11px] font-mono leading-relaxed ${isDark ? 'text-emerald-400/80' : 'text-emerald-650'}`}>
          {agent.summary}
        </p>
      )}

      {/* ---- Active scanline effect ---- */}
      {isActive && (
        <div
          className="absolute left-0 right-0 h-px bg-gradient-to-r from-transparent via-purple-400/40 dark:via-violet-400/40 to-transparent pointer-events-none animate-[scanLine_3s_linear_infinite]"
        />
      )}
    </div>
  );
}
export default AgentCard;
