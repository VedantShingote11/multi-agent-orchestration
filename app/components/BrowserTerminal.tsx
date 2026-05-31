// ================================================================
// AgentForge — BrowserTerminal (v3 — Interactive Overlay)
// xterm.js terminal emulator with local command execution capabilities.
// Captures user input, sends commands to the run API, and streams logs.
// Displays interactive approval overlay when installation confirms are needed.
// ================================================================
'use client';

import React, { useEffect, useRef, useState } from 'react';

interface BrowserTerminalProps {
  lines: string[];
  theme: 'light' | 'dark';
  sessionId: string;
  status: string;
  installCommands?: string[];
}

export default function BrowserTerminal({
  lines,
  theme,
  sessionId,
  status,
  installCommands = [],
}: BrowserTerminalProps) {
  const terminalRef = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const termInstanceRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const fitAddonRef = useRef<any>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const isDark = theme === 'dark';

  useEffect(() => {
    let active = true;
    let cleanupFn: (() => void) | undefined;

    const setupTerminal = async () => {
      // Dynamic imports to prevent Next.js SSR document reference errors
      const { Terminal } = await import('xterm');
      const { FitAddon } = await import('xterm-addon-fit');

      if (!active || !terminalRef.current) return;

      const term = new Terminal({
        cols: 80,
        rows: 24,
        cursorBlink: true,
        theme: isDark
          ? {
              background: '#0a0b16',
              foreground: '#22d3ee',
              cursor: '#22d3ee',
              black: '#000000',
              red: '#f43f5e',
              green: '#10b981',
              yellow: '#f59e0b',
              blue: '#3b82f6',
              magenta: '#8b5cf6',
              cyan: '#06b6d4',
              white: '#cbd5e1',
            }
          : {
              background: '#f8fafc',
              foreground: '#0f172a',
              cursor: '#0f172a',
              black: '#0f172a',
              red: '#ef4444',
              green: '#16a34a',
              yellow: '#d97706',
              blue: '#2563eb',
              magenta: '#7c3aed',
              cyan: '#0891b2',
              white: '#cbd5e1',
            },
        fontFamily: "'JetBrains Mono', Consolas, monospace",
        fontSize: 12.5,
        convertEol: true,
        scrollback: 2000,
        cursorStyle: 'underline',
      });

      const fitAddon = new FitAddon();
      term.loadAddon(fitAddon);
      term.open(terminalRef.current);

      // Delay fit execution slightly to ensure DOM has fully painted the container dimensions
      setTimeout(() => {
        if (active && terminalRef.current && terminalRef.current.clientWidth > 0) {
          try {
            fitAddon.fit();
          } catch (e) {
            console.warn('xterm-addon-fit failed on mount:', e);
          }
        }
      }, 60);

      termInstanceRef.current = term;
      fitAddonRef.current = fitAddon;

      // Populate history lines from agent stream
      lines.forEach((line) => {
        term.writeln(line);
      });

      // Show interactive prompt indicator
      term.writeln('');
      term.write('AF Sandbox $ ');

      // Command typing buffer
      let inputBuffer = '';
      let isExecuting = false;

      // Listen for keyboard input on xterm
      const onDataDisposable = term.onData(async (data) => {
        if (isExecuting) return; // Block typing during command execution

        const code = data.charCodeAt(0);

        // Enter key pressed
        if (code === 13) {
          const command = inputBuffer.trim();
          term.write('\r\n');
          
          if (command) {
            isExecuting = true;
            inputBuffer = '';
            
            try {
              const response = await fetch('/api/terminal/run', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ command, sessionId }),
              });

              if (!response.ok || !response.body) {
                term.writeln('✗ Failed to connect to execution terminal server.');
                isExecuting = false;
                term.write('\r\nAF Sandbox $ ');
                return;
              }

              const reader = response.body.getReader();
              const decoder = new TextDecoder();
              let streamBuffer = '';

              while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                streamBuffer += decoder.decode(value, { stream: true });
                const parts = streamBuffer.split('\n');
                streamBuffer = parts.pop() ?? '';

                for (const part of parts) {
                  if (!part.startsWith('data: ')) continue;
                  const jsonStr = part.slice(6).trim();
                  if (!jsonStr) continue;

                  try {
                    const event = JSON.parse(jsonStr);
                    if (event.type === 'stdout' || event.type === 'stderr') {
                      term.write(event.text);
                    } else if (event.type === 'exit') {
                      term.writeln(`\r\n✓ Process exited with code ${event.code}`);
                    } else if (event.type === 'error') {
                      term.writeln(`\r\n✗ Execution error: ${event.text}`);
                    }
                  } catch {
                    // skip malformed sse chunks
                  }
                }
              }
            } catch (err) {
              const msg = err instanceof Error ? err.message : String(err);
              term.writeln(`✗ Command failed to start: ${msg}`);
            }

            isExecuting = false;
          }

          term.write('\r\nAF Sandbox $ ');
        }
        // Backspace key pressed (Delete/ASCII 127 or Backspace/ASCII 8)
        else if (code === 127 || code === 8) {
          if (inputBuffer.length > 0) {
            inputBuffer = inputBuffer.slice(0, -1);
            // Erase characters visually on xterm screen
            term.write('\b \b');
          }
        }
        // Normal printable characters
        else if (code >= 32 && code < 127) {
          inputBuffer += data;
          term.write(data);
        }
      });

      const handleResize = () => {
        if (terminalRef.current && terminalRef.current.clientWidth > 0) {
          try {
            fitAddon.fit();
          } catch {
            // ignore layout fits
          }
        }
      };

      window.addEventListener('resize', handleResize);

      cleanupFn = () => {
        window.removeEventListener('resize', handleResize);
        onDataDisposable.dispose();
        term.dispose();
      };
    };

    setupTerminal();

    return () => {
      active = false;
      if (cleanupFn) cleanupFn();
    };
  }, [isDark, sessionId]);

  // Handle incoming stream updates from the planner/coder agents (replay/progress)
  useEffect(() => {
    const term = termInstanceRef.current;
    if (term && lines.length > 0) {
      term.clear();
      lines.forEach((line) => {
        term.writeln(line);
      });
      term.writeln('');
      term.write('AF Sandbox $ ');
    }
  }, [lines]);

  // Submit Approval / Skip Action
  const handleApproveAction = async (action: 'approve' | 'skip') => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      await fetch(`/api/sessions/${sessionId}/approve-install`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
    } catch (e) {
      console.error('Failed to submit terminal approval action:', e);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={`flex flex-col h-full rounded-xl border overflow-hidden relative transition-all duration-300 ${
      isDark ? 'bg-[#0a0b16] border-slate-900 shadow-md' : 'bg-slate-50 border-slate-200 shadow-sm'
    }`}>
      {/* Terminal Header Chrome */}
      <div className={`flex items-center justify-between px-4 py-2 border-b shrink-0 ${
        isDark ? 'bg-slate-950/60 border-slate-900 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-650'
      }`}>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
          <span className="text-[10px] font-bold uppercase tracking-wider ml-2.5 font-mono">
            Interactive Terminal
          </span>
        </div>
        <div className="text-[10px] font-mono select-none">
          bash — node v20.11.0
        </div>
      </div>

      {/* Terminal Viewport */}
      <div className="flex-1 p-3 min-h-0 relative">
        <div ref={terminalRef} className="h-full w-full" />

        {/* ── Interactive Approval Overlay ── */}
        {status === 'awaiting-install-approval' && (
          <div className={`absolute inset-0 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center select-none z-10 transition-all duration-500 ${
            isDark ? 'bg-slate-950/85 text-white' : 'bg-slate-100/90 text-slate-900'
          }`}>
            <div className="max-w-md w-full flex flex-col items-center gap-4 animate-scaleUp">
              {/* Alert Shield Icon */}
              <div className={`w-14 h-14 rounded-full flex items-center justify-center border text-2xl animate-pulse ${
                isDark 
                  ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400 shadow-lg shadow-cyan-500/5' 
                  : 'bg-blue-100 border-blue-200 text-blue-600'
              }`}>
                ⚡
              </div>

              {/* Header Text */}
              <div className="space-y-1">
                <h3 className="font-extrabold text-lg tracking-tight">
                  User Approval Required
                </h3>
                <p className={`text-xs px-2 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  The agent swarm needs your permission to run workspace installation commands on the server.
                </p>
              </div>

              {/* Planned Commands Panel */}
              <div className={`w-full p-3 rounded-lg border text-left font-mono text-[11px] overflow-x-auto max-h-32 shadow-inner leading-relaxed shrink-0 ${
                isDark ? 'bg-slate-950 border-slate-900 text-cyan-300' : 'bg-slate-200 border-slate-300 text-blue-800'
              }`}>
                {installCommands.length > 0 ? (
                  installCommands.map((cmd, idx) => (
                    <div key={idx} className="truncate">
                      <span className="text-slate-500 mr-2">$</span>{cmd}
                    </div>
                  ))
                ) : (
                  <div>$ npm install</div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3 w-full shrink-0">
                <button
                  onClick={() => handleApproveAction('approve')}
                  disabled={isSubmitting}
                  className={`flex-1 py-2.5 px-4 text-xs font-bold rounded-xl active:scale-[0.98] transition-all cursor-pointer ${
                    isDark
                      ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold shadow-md shadow-cyan-500/10 disabled:opacity-60'
                      : 'bg-blue-600 hover:bg-blue-500 text-white font-extrabold shadow-md shadow-blue-600/10 disabled:opacity-60'
                  }`}
                >
                  {isSubmitting ? 'Starting...' : 'Approve & Execute'}
                </button>
                <button
                  onClick={() => handleApproveAction('skip')}
                  disabled={isSubmitting}
                  className={`py-2.5 px-4 text-xs font-bold rounded-xl active:scale-[0.98] border transition-all cursor-pointer ${
                    isDark
                      ? 'bg-slate-900 border-slate-800 text-slate-350 hover:border-slate-700 hover:text-white disabled:opacity-60'
                      : 'bg-white border-slate-300 text-slate-650 hover:bg-slate-50 disabled:opacity-60'
                  }`}
                >
                  Skip
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
