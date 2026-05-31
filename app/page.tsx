// ================================================================
// AgentForge — Home Page (v2)
// Full state orchestrator for Landing, Workspace, and Sidebar.
// Manages light/dark UI themes and session history persistence via DB.
// ================================================================
'use client';

import React, { useState, useEffect } from 'react';
import { useAgentStream } from './components/hooks/useAgentStream';
import LandingHero from './components/LandingHero';
import SessionSidebar, { SessionSummary } from './components/SessionSidebar';
import WorkspaceLayout from './components/WorkspaceLayout';

export default function Home() {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [sessionFiles, setSessionFiles] = useState<any[]>([]);
  const [activeFilePath, setActiveFilePath] = useState<string | null>(null);

  const { state: streamState, start, reset, replayEvents } = useAgentStream();

  // Load theme preference on mount
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') as 'light' | 'dark' | null;
    if (savedTheme) {
      setTheme(savedTheme);
    }
  }, []);

  const handleToggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    localStorage.setItem('theme', nextTheme);
  };

  // Load session list on mount
  const loadSessionsList = async () => {
    try {
      const res = await fetch('/api/sessions');
      if (res.ok) {
        const data = await res.json();
        setSessions(data);
      }
    } catch (e) {
      console.error('Failed to load sessions:', e);
    }
  };

  useEffect(() => {
    loadSessionsList();
  }, []);

  // Sync files once code generation completes successfully
  useEffect(() => {
    if (streamState.done && activeSessionId) {
      const fetchDoneFiles = async () => {
        try {
          const res = await fetch(`/api/sessions/${activeSessionId}`);
          if (res.ok) {
            const session = await res.json();
            setSessionFiles(session.files || []);
            if (session.files && session.files.length > 0) {
              setActiveFilePath(session.files[0].spec.path);
            }
            // Reload sidebar list to update status dot
            loadSessionsList();
          }
        } catch (e) {
          console.error('Error fetching completed session files:', e);
        }
      };
      fetchDoneFiles();
    }
  }, [streamState.done, activeSessionId]);

  // Sync generated files in real-time during agent execution!
  useEffect(() => {
    if (streamState.running && streamState.files.length > 0) {
      const mappedFiles = streamState.files
        .filter((f) => f.status === 'done')
        .map((f) => ({
          spec: { path: f.path, language: f.language },
          content: f.content || '',
        }));
      if (mappedFiles.length > 0) {
        setSessionFiles(mappedFiles);
        if (!activeFilePath) {
          setActiveFilePath(mappedFiles[0].spec.path);
        }
      }
    }
  }, [streamState.files, streamState.running, activeFilePath]);

  // Handle sidebar session selection
  const handleSelectSession = async (id: string) => {
    try {
      const res = await fetch(`/api/sessions/${id}`);
      if (res.ok) {
        const session = await res.json();
        setActiveSessionId(id);
        
        // Replay events to set agent statuses and terminal lines
        replayEvents(session.events || [], session.status, session.prompt, session.errorMessage);
        
        // Populate files
        setSessionFiles(session.files || []);
        
        if (session.files && session.files.length > 0) {
          setActiveFilePath(session.files[0].spec.path);
        } else {
          setActiveFilePath(null);
        }
      }
    } catch (e) {
      console.error('Failed to load session details:', e);
    }
  };

  // Create new session and start orchestration pipeline
  const handleStartProject = async (prompt: string) => {
    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });
      if (!res.ok) throw new Error('Failed to create session');
      const session = await res.json();

      setActiveSessionId(session._id);
      setSessionFiles([]);
      setActiveFilePath(null);
      
      // Instantly add to list
      setSessions((prev) => [session, ...prev]);

      // Start streaming agent events
      await start(prompt, session._id);

      // Refresh final list
      loadSessionsList();
    } catch (e) {
      console.error('Failed to execute project swarm:', e);
    }
  };

  // Send chat instruction and start swarm on existing session
  const handleChatSubmit = async (prompt: string) => {
    if (!activeSessionId) return;

    try {
      // Start streaming agent events on the existing session ID!
      await start(prompt, activeSessionId);

      // Refresh final list to update status dot
      loadSessionsList();
    } catch (e) {
      console.error('Failed to execute chat swarm:', e);
    }
  };

  // Switch workspace back to landing screen
  const handleNewSession = () => {
    setActiveSessionId(null);
    setSessionFiles([]);
    setActiveFilePath(null);
    reset();
  };

  // Delete session from DB and update state
  const handleDeleteSession = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this session? This action is irreversible.')) {
      return;
    }

    try {
      const res = await fetch(`/api/sessions/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setSessions((prev) => prev.filter((s) => s._id !== id));
        if (activeSessionId === id) {
          handleNewSession();
        }
      }
    } catch (e) {
      console.error('Failed to delete session:', e);
    }
  };

  // Save in-browser edits to MongoDB
  const handleUpdateFileContent = async (path: string, newContent: string) => {
    if (!activeSessionId) return;

    // Optimistic state update
    const updatedFiles = sessionFiles.map((f) =>
      f.spec.path === path ? { ...f, content: newContent } : f
    );
    setSessionFiles(updatedFiles);

    try {
      await fetch(`/api/sessions/${activeSessionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ files: updatedFiles }),
      });
    } catch (e) {
      console.error('Failed to sync code edits with database:', e);
    }
  };

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const isWorkspaceActive = activeSessionId !== null;
  const isDark = theme === 'dark';

  return (
    <div className={`relative flex h-screen w-screen overflow-hidden transition-colors duration-500 ${
      isDark ? 'dark bg-[#050510]' : 'light bg-slate-50'
    }`}>
      {/* ── Left Sidebar: Chat History ── */}
      {sidebarOpen && (
        <SessionSidebar
          sessions={sessions}
          activeSessionId={activeSessionId}
          onSelectSession={handleSelectSession}
          onNewSession={handleNewSession}
          onDeleteSession={handleDeleteSession}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onCollapse={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Expand Sidebar Toggle Button ── */}
      {!sidebarOpen && (
        <button
          onClick={() => setSidebarOpen(true)}
          className={`absolute top-4 left-4 z-50 p-2.5 rounded-xl border shadow-md transition-all hover:scale-105 active:scale-95 ${
            isDark 
              ? 'bg-[#0b0c1e]/90 border-slate-800 text-cyan-400 hover:border-slate-700 hover:text-cyan-300 shadow-cyan-500/5' 
              : 'bg-white/95 border-slate-200 text-blue-600 hover:border-slate-350 hover:text-blue-700 shadow-slate-200'
          }`}
          title="Expand Sidebar"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      )}

      {/* ── Main Panel: Landing Page or Workspace panels ── */}
      <main className="flex-1 h-full min-w-0 overflow-hidden border-slate-200 dark:border-slate-900">
        {isWorkspaceActive ? (
          <WorkspaceLayout
            state={streamState}
            sessionId={activeSessionId}
            files={sessionFiles}
            activeFilePath={activeFilePath}
            onSelectFile={setActiveFilePath}
            onUpdateFileContent={handleUpdateFileContent}
            theme={theme}
            onNewProject={handleNewSession}
            onSubmitChat={handleChatSubmit}
          />
        ) : (
          <LandingHero 
            onSubmitPrompt={handleStartProject} 
            theme={theme} 
          />
        )}
      </main>
    </div>
  );
}
