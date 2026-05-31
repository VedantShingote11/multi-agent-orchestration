'use client';

import { useEffect, useRef } from 'react';

interface TerminalPanelProps {
  lines: string[];
}

const LINE_COLOR = (line: string) => {
  if (line.startsWith('$'))  return 'text-cyan-300';
  if (line.startsWith('✓'))  return 'text-emerald-400';
  if (line.startsWith('✗'))  return 'text-red-400';
  if (line.startsWith('⚠️')) return 'text-amber-400';
  if (line.startsWith('>'))  return 'text-violet-300';
  return 'text-white/55';
};

export function TerminalPanel({ lines }: TerminalPanelProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines]);

  return (
    <div className="flex flex-col h-full">
      {/* Terminal chrome bar */}
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-white/8 bg-black/30 rounded-t-xl flex-shrink-0">
        <span className="w-3 h-3 rounded-full bg-red-500/70" />
        <span className="w-3 h-3 rounded-full bg-amber-500/70" />
        <span className="w-3 h-3 rounded-full bg-emerald-500/70" />
        <span className="ml-3 text-xs text-white/30 font-mono">terminal</span>
      </div>

      {/* Output */}
      <div className="flex-1 overflow-y-auto px-4 py-3 font-mono text-xs leading-relaxed">
        {lines.length === 0 ? (
          <div className="flex items-center gap-2 text-white/20">
            <span className="w-2 h-4 bg-white/30 animate-[blink_1s_step-end_infinite]" />
            <span>Waiting for terminal output...</span>
          </div>
        ) : (
          <>
            {lines.map((line, i) => (
              <div
                key={i}
                className={`whitespace-pre-wrap break-all animate-[fadeUp_0.2s_ease-out_both] ${LINE_COLOR(line)}`}
                style={{ animationDelay: `${Math.min(i * 20, 300)}ms` }}
              >
                {line}
              </div>
            ))}
            {/* Blinking cursor at end */}
            <div className="flex items-center gap-1 mt-1">
              <span className="text-cyan-300">$</span>
              <span className="w-2 h-3.5 bg-cyan-300/70 animate-[pulse_1s_step-end_infinite]" />
            </div>
          </>
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
