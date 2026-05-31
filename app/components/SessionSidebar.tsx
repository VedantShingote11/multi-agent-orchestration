// ================================================================
// AgentForge — SessionSidebar (v2)
// Relevance AI-inspired chat history sidebar. Shows lists of sessions,
// statuses, dates, delete controls, theme toggles, and new session action.
// ================================================================
'use client';

import React from 'react';

export interface SessionSummary {
  _id: string;
  name: string;
  prompt: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

interface SessionSidebarProps {
  sessions: SessionSummary[];
  activeSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewSession: () => void;
  onDeleteSession: (id: string, e: React.MouseEvent) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onCollapse: () => void;
}

export default function SessionSidebar({
  sessions,
  activeSessionId,
  onSelectSession,
  onNewSession,
  onDeleteSession,
  theme,
  onToggleTheme,
  onCollapse,
}: SessionSidebarProps) {
  const isDark = theme === 'dark';

  // Format date helper
  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  // Get status dot classes
  const getStatusDot = (status: string) => {
    switch (status) {
      case 'done':
        return 'bg-emerald-500 ring-emerald-500/20';
      case 'error':
        return 'bg-rose-500 ring-rose-500/20';
      case 'idle':
        return 'bg-slate-400 ring-slate-400/20';
      default:
        return 'bg-cyan-500 ring-cyan-500/20 animate-pulse';
    }
  };

  return (
    <aside className={`w-80 flex flex-col h-full border-r select-none transition-all duration-300 ${
      isDark ? 'bg-[#0b0c1e] border-slate-900 text-slate-200' : 'bg-white border-slate-200 text-slate-800'
    }`}>
      {/* ── Top Header & New Session Button ── */}
      <div className="p-4 border-b flex flex-col gap-3 shrink-0 border-inherit">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`h-8 w-8 rounded-lg flex items-center justify-center font-black text-sm tracking-wider select-none ${
              isDark ? 'bg-gradient-to-tr from-cyan-500 to-purple-600 text-slate-950' : 'bg-gradient-to-tr from-blue-600 to-indigo-600 text-white'
            }`}>
              AF
            </div>
            <span className="font-bold text-lg tracking-wide">AgentForge</span>
          </div>

          {/* Collapse Button */}
          <button
            onClick={onCollapse}
            className={`p-1.5 rounded-lg border transition-all hover:scale-105 active:scale-95 ${
              isDark
                ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-800 hover:border-slate-300'
            }`}
            title="Collapse Sidebar"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>
        </div>

        <button
          onClick={onNewSession}
          className={`w-full py-2.5 px-4 rounded-xl font-semibold flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.98] border ${
            isDark
              ? 'bg-slate-900 hover:bg-slate-850 border-slate-800 text-cyan-400 hover:border-slate-700 shadow-cyan-500/5'
              : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-blue-600 hover:border-slate-300'
          }`}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          New Session
        </button>
      </div>

      {/* ── Sessions List ── */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1.5 scrollbar-thin">
        <div className={`px-2 text-xs font-semibold uppercase tracking-wider mb-2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
          Recent Sessions ({sessions.length})
        </div>

        {sessions.length === 0 ? (
          <div className={`text-center py-8 text-sm ${isDark ? 'text-slate-550' : 'text-slate-400'}`}>
            No sessions yet.
          </div>
        ) : (
          sessions.map((session) => {
            const isActive = session._id === activeSessionId;
            return (
              <div
                key={session._id}
                onClick={() => onSelectSession(session._id)}
                className={`group relative flex items-center justify-between p-3 rounded-xl cursor-pointer border transition-all duration-150 ${
                  isActive
                    ? isDark
                      ? 'bg-slate-900/80 border-slate-800 text-cyan-400 shadow-inner'
                      : 'bg-blue-50/50 border-blue-100 text-blue-700'
                    : isDark
                      ? 'bg-transparent border-transparent text-slate-400 hover:bg-slate-900/40 hover:text-slate-200 hover:border-slate-900'
                      : 'bg-transparent border-transparent text-slate-650 hover:bg-slate-50 hover:text-slate-900 hover:border-slate-100'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 pr-4">
                  {/* Status Indicator */}
                  <span className={`h-2 w-2 rounded-full ring-4 shrink-0 ${getStatusDot(session.status)}`} />
                  
                  {/* Title / Info */}
                  <div className="min-w-0">
                    <div className="font-semibold text-sm truncate leading-tight">
                      {session.name || 'Untitled Project'}
                    </div>
                    <div className={`text-[10px] mt-0.5 ${isDark ? 'text-slate-550' : 'text-slate-400'}`}>
                      {formatDate(session.createdAt)}
                    </div>
                  </div>
                </div>

                {/* Delete Button (visible on hover) */}
                <button
                  onClick={(e) => onDeleteSession(session._id, e)}
                  className={`opacity-0 group-hover:opacity-100 p-1.5 rounded-lg transition-all ${
                    isDark
                      ? 'hover:bg-slate-800 text-slate-500 hover:text-rose-400'
                      : 'hover:bg-slate-200 text-slate-450 hover:text-rose-600'
                  }`}
                  title="Delete Session"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* ── Bottom Controls (Theme Toggle) ── */}
      <div className="p-4 border-t flex items-center justify-between border-inherit shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-emerald-500/20" />
          <span className={`text-xs font-semibold tracking-wide ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
            Connected
          </span>
        </div>

        {/* Theme Toggle Switch */}
        <button
          onClick={onToggleTheme}
          className={`p-2.5 rounded-xl border transition-all hover:scale-105 active:scale-95 ${
            isDark
              ? 'bg-slate-900 border-slate-800 hover:border-slate-700 text-yellow-400'
              : 'bg-slate-50 border-slate-200 hover:border-slate-350 text-indigo-600'
          }`}
          aria-label="Toggle Theme"
          title={`Switch to ${isDark ? 'Light' : 'Dark'} Mode`}
        >
          {isDark ? (
            /* Sun Icon */
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m12.728 12.728l.707.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
            </svg>
          ) : (
            /* Moon Icon */
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>
          )}
        </button>
      </div>
    </aside>
  );
}
