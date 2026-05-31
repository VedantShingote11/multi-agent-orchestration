// ================================================================
// AgentForge — WorkspaceLayout (v3 — Incremental Swarm & Chat)
// The multi-panel workspace view. Contains project headers, agents stack,
// interactive file tree, Monaco code editor, xterm.js terminal, and the
// brand new sliding, real-time Agent Chat Sidebar for multi-turn edits!
// ================================================================
'use client';

import React, { useState, useRef, useEffect } from 'react';
import type { StreamState } from './hooks/useAgentStream';
import AgentCard from './AgentCard';
import FileTree from './FileTree';
import CodeEditor from './CodeEditor';
import BrowserTerminal from './BrowserTerminal';

interface WorkspaceLayoutProps {
  state: StreamState;
  sessionId: string;
  files: Array<{ spec: { path: string; language: string }; content: string }>;
  activeFilePath: string | null;
  onSelectFile: (path: string) => void;
  onUpdateFileContent: (path: string, content: string) => void;
  theme: 'light' | 'dark';
  onNewProject: () => void;
  onSubmitChat?: (message: string) => void;
}

export default function WorkspaceLayout({
  state,
  sessionId,
  files,
  activeFilePath,
  onSelectFile,
  onUpdateFileContent,
  theme,
  onNewProject,
  onSubmitChat,
}: WorkspaceLayoutProps) {
  const isDark = theme === 'dark';
  const donePct = state.totalFiles > 0 ? Math.round((state.fileCount / state.totalFiles) * 100) : 0;

  // Chat panel states
  const [chatOpen, setChatOpen] = useState(true);
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat feed
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [state.events, state.running]);

  const handleDownloadZip = () => {
    window.open(`/api/sessions/${sessionId}/download`, '_blank');
  };

  const handleSendChat = (e?: React.FormEvent) => {
    e?.preventDefault();
    const prompt = chatInput.trim();
    if (!prompt || state.running || !onSubmitChat) return;

    onSubmitChat(prompt);
    setChatInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendChat();
    }
  };

  // Reconstruct chat feed chronologically from session state events
  const getChatMessages = () => {
    const messages: Array<{ id: string; sender: 'user' | 'agent'; text: string; label?: string }> = [];

    // Add initial prompt
    if (state.projectPath || state.events.length > 0 || state.userPrompt) {
      messages.push({
        id: 'initial',
        sender: 'user',
        text: state.userPrompt || 'Build my project scaffold.',
      });
    }

    // Parse events into user inputs or agent outcomes
    state.events.forEach((evt, idx) => {
      if (evt.type === 'user_chat_message') {
        messages.push({
          id: `user-${idx}`,
          sender: 'user',
          text: evt.message,
        });
      } else if (evt.type === 'agent_done' && evt.summary) {
        messages.push({
          id: `agent-${idx}`,
          sender: 'agent',
          label: evt.agent.charAt(0).toUpperCase() + evt.agent.slice(1),
          text: evt.summary,
        });
      } else if (evt.type === 'orchestration_error') {
        messages.push({
          id: `error-${idx}`,
          sender: 'agent',
          label: 'System Error',
          text: `⚠️ Swarm error: ${evt.error}`,
        });
      }
    });

    return messages;
  };

  const chatMessages = getChatMessages();

  // Find the active running agent to display in chat loader
  const activeAgent = state.agents.find(a => a.status === 'thinking' || a.status === 'retrying');

  return (
    <div className={`flex flex-col h-full w-full overflow-hidden transition-colors duration-300 ${
      isDark ? 'bg-[#050510] text-slate-100' : 'bg-slate-50 text-slate-900'
    }`}>
      {/* ── Header ── */}
      <header className={`flex flex-col sm:flex-row sm:items-center sm:justify-between px-6 py-4 border-b shrink-0 gap-3 border-inherit ${
        isDark ? 'bg-[#08091a]/40' : 'bg-white/95'
      }`}>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3">
            <h1 className="font-extrabold text-xl tracking-tight truncate">
              {state.projectPath ? state.projectPath.split('/').pop() : 'Orchestration Workspace'}
            </h1>
            
            {/* Status Pill */}
            {state.running && (
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                isDark ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' : 'bg-blue-150 text-blue-700'
              }`}>
                <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                Forging Code
              </span>
            )}
            {state.status === 'awaiting-install-approval' && (
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                isDark ? 'bg-amber-500/10 text-amber-450 border border-amber-500/25' : 'bg-amber-100 text-amber-700'
              }`}>
                Awaiting Approval
              </span>
            )}
            {state.done && (
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                isDark ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-emerald-100 text-emerald-700'
              }`}>
                Completed
              </span>
            )}
            {state.error && (
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                isDark ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' : 'bg-rose-100 text-rose-700'
              }`}>
                Error
              </span>
            )}
          </div>

          <p className={`text-xs mt-1 truncate max-w-xl font-mono ${isDark ? 'text-slate-450' : 'text-slate-500'}`}>
            Prompt: {state.error ? state.error : state.running ? 'Assembling changes...' : 'Codebase is ready for deployment.'}
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Hallucinations counter */}
          {state.hallucinationCount > 0 && (
            <div className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
              isDark ? 'bg-amber-400/10 border border-amber-400/25 text-amber-300' : 'bg-amber-50 border border-amber-200 text-amber-700'
            }`}>
              🔍 {state.hallucinationCount} Hallucination{state.hallucinationCount !== 1 ? 's' : ''} caught & fixed
            </div>
          )}

          {/* File Generation Progress */}
          {state.totalFiles > 0 && (
            <div className="hidden lg:flex items-center gap-2 text-xs">
              <div className={`w-28 h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}>
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${
                    isDark ? 'from-cyan-400 to-purple-500' : 'from-blue-500 to-indigo-500'
                  } transition-[width] duration-500`}
                  style={{ width: `${donePct}%` }}
                />
              </div>
              <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>
                {state.fileCount}/{state.totalFiles} files
              </span>
            </div>
          )}

          {/* Download Zip */}
          <button
            onClick={handleDownloadZip}
            disabled={files.length === 0}
            className={`px-4 py-2 text-xs font-bold rounded-xl flex items-center gap-2 transition-all active:scale-[0.98] ${
              files.length > 0
                ? isDark
                  ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold cursor-pointer shadow-md shadow-cyan-500/10'
                  : 'bg-blue-600 hover:bg-blue-500 text-white font-extrabold cursor-pointer shadow-md shadow-blue-600/10'
                : 'bg-slate-500/10 text-slate-400 border border-slate-500/10 cursor-not-allowed'
            }`}
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Download ZIP
          </button>

          {/* Collapsible Chat Panel Toggle */}
          <button
            onClick={() => setChatOpen(!chatOpen)}
            className={`px-3 py-2 text-xs font-bold rounded-xl border flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer ${
              chatOpen
                ? isDark
                  ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400'
                  : 'bg-blue-50 border-blue-200 text-blue-600'
                : isDark
                  ? 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  : 'bg-white border-slate-200 text-slate-650 hover:bg-slate-50'
            }`}
          >
            💬 Chat Sidebar
          </button>

          {/* Back/Reset */}
          <button
            onClick={onNewProject}
            className={`px-4 py-2 text-xs font-bold rounded-xl border transition-all active:scale-[0.98] ${
              isDark
                ? 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                : 'bg-white border-slate-200 text-slate-650 hover:border-slate-350 shadow-sm'
            }`}
          >
            ← Home
          </button>
        </div>
      </header>

      {/* ── Main Workspace Body ── */}
      <div className="flex-1 flex overflow-hidden border-inherit">
        {/* ── Left Column: Swarm Status + File Tree (width: 320px) ── */}
        <div className={`w-80 flex flex-col border-r h-full overflow-hidden shrink-0 border-inherit ${
          isDark ? 'bg-[#08091a]/20' : 'bg-white'
        }`}>
          {/* Agent Stack Section (Top 55%) */}
          <div className="flex-[1.2] flex flex-col p-4 overflow-hidden border-b border-inherit">
            <h2 className={`text-[10px] font-bold uppercase tracking-wider mb-2.5 shrink-0 ${
              isDark ? 'text-slate-500' : 'text-slate-400'
            }`}>
              Agent Forge swarm status
            </h2>
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 scrollbar-thin">
              {state.agents.map((agent, i) => (
                <AgentCard key={agent.name} agent={agent} index={i} theme={theme} />
              ))}
            </div>
          </div>

          {/* File Tree Section (Bottom 45%) */}
          <div className="flex-[0.8] flex flex-col p-4 overflow-hidden">
            <h2 className={`text-[10px] font-bold uppercase tracking-wider mb-2.5 shrink-0 ${
              isDark ? 'text-slate-500' : 'text-slate-400'
            }`}>
              Generated codebase files
            </h2>
            <div className="flex-1 overflow-y-auto pr-1 scrollbar-thin">
              <FileTree
                files={state.files}
                activeFilePath={activeFilePath}
                onSelectFile={onSelectFile}
                theme={theme}
              />
            </div>
          </div>
        </div>

        {/* ── Center Column: Code Editor + Terminal (flex-1) ── */}
        <div className="flex-1 flex flex-col h-full p-4 gap-4 overflow-hidden">
          {/* Monaco Editor (65% height) */}
          <div className="flex-[1.8] min-h-0">
            <CodeEditor
              files={files}
              activeFilePath={activeFilePath}
              onSelectFile={onSelectFile}
              onUpdateFileContent={onUpdateFileContent}
              theme={theme}
            />
          </div>

          {/* Terminal output (35% height) */}
          <div className="flex-[0.7] min-h-0">
            <BrowserTerminal 
              lines={state.terminalLines} 
              theme={theme} 
              sessionId={sessionId} 
              status={state.status}
              installCommands={state.installCommands}
            />
          </div>
        </div>

        {/* ── Right Column: Interactive Chat Sidebar (width: 384px) ── */}
        <div className={`h-full overflow-hidden border-inherit flex flex-col transition-all duration-300 ${
          chatOpen ? 'w-96 border-l shrink-0' : 'w-0 border-none pointer-events-none'
        } ${isDark ? 'bg-[#08091a]/40' : 'bg-white'}`}>
          
          {/* Sidebar Title Header */}
          <div className={`p-4 border-b shrink-0 flex items-center justify-between border-inherit ${
            isDark ? 'bg-slate-950/20' : 'bg-slate-50'
          }`}>
            <div className="flex items-center gap-2">
              <span className="text-base">💬</span>
              <span className="font-extrabold text-sm tracking-tight select-none">
                Interactive Swarm Chat
              </span>
            </div>
            <button
              onClick={() => setChatOpen(false)}
              className={`p-1 rounded-lg hover:scale-105 active:scale-95 transition-all text-xs ${
                isDark ? 'hover:bg-slate-900 text-slate-500 hover:text-slate-350' : 'hover:bg-slate-200 text-slate-500 hover:text-slate-700'
              }`}
              title="Close Sidebar"
            >
              ✕
            </button>
          </div>

          {/* Chat Messages Feed */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col max-w-[85%] ${
                  msg.sender === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'
                }`}
              >
                {/* Message Sender label */}
                <span className={`text-[9px] font-bold uppercase tracking-wider mb-1 select-none ${
                  isDark ? 'text-slate-500' : 'text-slate-400'
                }`}>
                  {msg.sender === 'user' ? 'You' : msg.label || 'Agent Swarm'}
                </span>
                
                {/* Bubble content */}
                <div className={`p-3 rounded-2xl text-xs leading-relaxed ${
                  msg.sender === 'user'
                    ? isDark
                      ? 'bg-cyan-500 text-slate-950 font-semibold rounded-tr-none shadow-md shadow-cyan-500/5'
                      : 'bg-blue-600 text-white rounded-tr-none shadow-md shadow-blue-600/5'
                    : isDark
                      ? 'bg-slate-950 border border-slate-900 text-slate-300 rounded-tl-none leading-relaxed'
                      : 'bg-slate-100 border border-slate-200 text-slate-800 rounded-tl-none leading-relaxed'
                }`}>
                  {msg.text}
                </div>
              </div>
            ))}

            {/* Dynamic Swarm Typing Indicator */}
            {state.running && (
              <div className="flex flex-col max-w-[85%] mr-auto items-start animate-pulse">
                <span className={`text-[9px] font-bold uppercase tracking-wider mb-1 select-none ${
                  isDark ? 'text-slate-500' : 'text-slate-400'
                }`}>
                  {activeAgent ? `${activeAgent.label} Agent` : 'Swarm'}
                </span>
                <div className={`p-3 rounded-2xl rounded-tl-none flex items-center gap-2 text-xs font-medium ${
                  isDark ? 'bg-slate-950 border border-slate-900 text-cyan-400' : 'bg-slate-100 border border-slate-200 text-blue-600'
                }`}>
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-current opacity-75" />
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-current" />
                  </span>
                  {activeAgent ? activeAgent.thoughts[activeAgent.thoughts.length - 1] || 'Thinking...' : 'Orchestrating plans...'}
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Chat Form Input */}
          <form
            onSubmit={handleSendChat}
            className={`p-4 border-t border-inherit shrink-0 ${
              isDark ? 'bg-slate-950/10' : 'bg-white'
            }`}
          >
            <div className="relative flex items-end">
              <textarea
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={state.running ? "Swarm is generating code..." : "Ask the agent to make further changes..."}
                disabled={state.running}
                rows={2}
                className={`w-full py-2.5 pl-3 pr-12 text-xs rounded-xl border focus:outline-none resize-none scrollbar-none transition-all ${
                  isDark
                    ? 'bg-slate-950 border-slate-900 text-slate-200 placeholder-slate-650 focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20'
                    : 'bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-200'
                }`}
              />
              <button
                type="submit"
                disabled={!chatInput.trim() || state.running}
                className={`absolute right-2 bottom-2.5 p-2 rounded-lg active:scale-95 transition-all shrink-0 cursor-pointer ${
                  chatInput.trim() && !state.running
                    ? isDark
                      ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400 shadow-md shadow-cyan-500/10'
                      : 'bg-blue-600 text-white hover:bg-blue-500 shadow-md shadow-blue-600/10'
                    : isDark
                      ? 'bg-slate-900 text-slate-650 cursor-not-allowed'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
                title="Send instruction"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </button>
            </div>
            <div className={`text-[10px] mt-1.5 select-none font-medium ${isDark ? 'text-slate-650' : 'text-slate-400'}`}>
              Press Enter to send, Shift+Enter for new line.
            </div>
          </form>

        </div>
      </div>
    </div>
  );
}
