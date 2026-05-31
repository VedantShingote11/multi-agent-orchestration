'use client';

import { useState } from 'react';

const EXAMPLE_PROMPTS = [
  'REST API with Express.js + TypeScript + CRUD for todos',
  'React dashboard with charts and dark mode',
  'CLI tool in Node.js that converts JSON to CSV',
  'Next.js blog with MDX support and SEO',
  'WebSocket chat server with rooms',
];

interface PromptInputProps {
  onSubmit: (prompt: string) => void;
  disabled?: boolean;
}

export function PromptInput({ onSubmit, disabled }: PromptInputProps) {
  const [prompt, setPrompt] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (prompt.trim() && !disabled) onSubmit(prompt.trim());
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      handleSubmit(e as unknown as React.FormEvent);
    }
  };

  return (
    <div className="relative z-10 flex flex-col items-center gap-8 w-full max-w-2xl mx-auto px-4 py-12 animate-[fadeUp_0.6s_ease-out_both]">

      {/* ── Hero ── */}
      <div className="flex flex-col items-center gap-4 text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/8 text-cyan-300 text-xs font-semibold uppercase tracking-widest">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_6px_#00d4ff]" />
          Multi-Agent AI System
        </div>

        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-none text-white">
          Build anything with{' '}
          <span className="bg-gradient-to-r from-cyan-400 via-violet-500 to-pink-500 bg-[length:200%_auto] bg-clip-text text-transparent animate-[shimmer_3s_linear_infinite]">
            AI agents
          </span>
        </h1>

        <p className="text-base text-white/50 max-w-md leading-relaxed">
          7 specialized agents collaborate to design, code, review, and ship your project
        </p>
      </div>

      {/* ── Input form ── */}
      <form className="flex flex-col gap-4 w-full" onSubmit={handleSubmit}>
        <div className="relative">
          <textarea
            id="prompt-input"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe your project... e.g. 'Build a REST API for a todo app with Express and TypeScript'"
            disabled={disabled}
            rows={4}
            className="
              w-full px-5 py-4 rounded-xl
              bg-[#12122a] border border-white/10
              text-white/90 placeholder-white/25
              font-[Inter] text-sm leading-relaxed
              resize-y min-h-[110px]
              outline-none transition-all duration-200
              focus:border-cyan-400/60 focus:shadow-[0_0_0_3px_rgba(0,212,255,0.1),0_0_20px_rgba(0,212,255,0.15)]
              disabled:opacity-50 disabled:cursor-not-allowed
            "
          />
          <div className="absolute bottom-3 right-4 text-xs text-white/25 pointer-events-none select-none">
            <kbd className="px-1.5 py-0.5 rounded border border-white/10 bg-white/5 font-mono text-[10px]">Ctrl</kbd>
            {' + '}
            <kbd className="px-1.5 py-0.5 rounded border border-white/10 bg-white/5 font-mono text-[10px]">Enter</kbd>
          </div>
        </div>

        <button
          id="generate-btn"
          type="submit"
          disabled={disabled || !prompt.trim()}
          className="
            self-start inline-flex items-center gap-2 px-7 py-3.5
            rounded-full font-semibold text-sm text-white
            bg-gradient-to-r from-cyan-400 via-violet-500 to-pink-500
            shadow-[0_0_20px_rgba(0,212,255,0.3)]
            transition-all duration-200
            hover:shadow-[0_0_30px_rgba(0,212,255,0.5),0_8px_24px_rgba(0,0,0,0.4)] hover:-translate-y-0.5
            active:translate-y-0
            disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none disabled:translate-y-0
          "
        >
          {disabled ? (
            <>
              <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              Agents working...
            </>
          ) : (
            <>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5,3 19,12 5,21" />
              </svg>
              Generate Project
            </>
          )}
        </button>
      </form>

      {/* ── Example chips ── */}
      {!disabled && (
        <div className="w-full flex flex-col gap-3">
          <span className="text-[11px] text-white/30 font-semibold uppercase tracking-widest">
            Try an example
          </span>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_PROMPTS.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => setPrompt(ex)}
                className="
                  px-3 py-1.5 rounded-full text-xs border border-white/10
                  bg-white/3 text-white/50
                  hover:border-cyan-400/40 hover:text-cyan-300 hover:bg-cyan-400/6
                  transition-all duration-200 whitespace-nowrap
                "
              >
                {ex}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Feature pills ── */}
      <div className="flex flex-wrap gap-4 justify-center">
        {[
          { icon: '🤖', label: '7 Agents' },
          { icon: '🔍', label: 'Hallucination Guard' },
          { icon: '⚡', label: 'GPT-4o Powered' },
          { icon: '📁', label: 'Real Files Written' },
        ].map(({ icon, label }) => (
          <div key={label} className="flex items-center gap-2 text-xs text-white/35 font-medium">
            <span>{icon}</span>
            <span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
