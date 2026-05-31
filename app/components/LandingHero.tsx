// ================================================================
// AgentForge — LandingHero (v2)
// Premium animated landing screen with floating particles, glowing orbs,
// and a glassmorphism prompt input. Supports both Light and Dark themes.
// ================================================================
'use client';

import React, { useState, useEffect } from 'react';

interface LandingHeroProps {
  onSubmitPrompt: (prompt: string) => void;
  theme: 'light' | 'dark';
}

interface Particle {
  id: number;
  x: number;
  y: number;
  size: number;
  delay: number;
  duration: number;
}

export default function LandingHero({ onSubmitPrompt, theme }: LandingHeroProps) {
  const [prompt, setPrompt] = useState('');
  const [particles, setParticles] = useState<Particle[]>([]);

  // Generate random floating particles on load
  useEffect(() => {
    const newParticles = Array.from({ length: 18 }).map((_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 6 + 2,
      delay: Math.random() * 5,
      duration: Math.random() * 10 + 10,
    }));
    setParticles(newParticles);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (prompt.trim()) {
      onSubmitPrompt(prompt.trim());
    }
  };

  const isDark = theme === 'dark';

  return (
    <div className={`relative flex flex-col items-center justify-center min-h-screen px-4 overflow-hidden transition-colors duration-500 ${
      isDark ? 'bg-[#050510] text-slate-100' : 'bg-slate-50 text-slate-900'
    }`}>
      {/* ── Background Grid Overlay ── */}
      <div 
        className={`absolute inset-0 opacity-15 pointer-events-none ${
          isDark 
            ? 'bg-[linear-gradient(to_right,#1f2937_1px,transparent_1px),linear-gradient(to_bottom,#1f2937_1px,transparent_1px)]' 
            : 'bg-[linear-gradient(to_right,#cbd5e1_1px,transparent_1px),linear-gradient(to_bottom,#cbd5e1_1px,transparent_1px)]'
        } bg-[size:4rem_4rem]`}
      />

      {/* ── Blur Gradient Orbs ── */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Orb 1: Cyan/Blue */}
        <div 
          className={`absolute rounded-full filter blur-[100px] opacity-25 w-[350px] h-[350px] top-[10%] left-[10%] animate-pulse ${
            isDark ? 'bg-cyan-500' : 'bg-blue-300'
          }`}
          style={{ animationDuration: '8s' }}
        />
        {/* Orb 2: Purple/Violet */}
        <div 
          className={`absolute rounded-full filter blur-[120px] opacity-20 w-[450px] h-[450px] bottom-[15%] right-[5%] animate-pulse ${
            isDark ? 'bg-purple-600' : 'bg-purple-300'
          }`}
          style={{ animationDuration: '12s' }}
        />
        {/* Orb 3: Pink/Rose */}
        <div 
          className={`absolute rounded-full filter blur-[90px] opacity-15 w-[300px] h-[300px] bottom-[20%] left-[25%] animate-pulse ${
            isDark ? 'bg-pink-500' : 'bg-rose-200'
          }`}
          style={{ animationDuration: '6s' }}
        />
      </div>

      {/* ── Floating Particles ── */}
      <div className="absolute inset-0 pointer-events-none">
        {particles.map((p) => (
          <div
            key={p.id}
            className={`absolute rounded-full opacity-40 transition-colors ${
              isDark ? 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.5)]' : 'bg-blue-500'
            }`}
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animation: `fadeUp ${p.duration}s infinite linear`,
              animationDelay: `${p.delay}s`,
            }}
          />
        ))}
      </div>

      {/* ── Content Wrapper ── */}
      <div className="relative z-10 max-w-3xl w-full text-center flex flex-col items-center animate-[fadeUp_0.8s_ease-out]">
        {/* Logo Badge */}
        <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold tracking-wider uppercase mb-6 shadow-sm transition-all duration-300 ${
          isDark 
            ? 'bg-slate-900/60 border-slate-800 text-cyan-400 shadow-cyan-500/5' 
            : 'bg-white/90 border-slate-200 text-blue-600 shadow-blue-500/5'
        }`}>
          <span className="flex h-2 w-2 relative">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isDark ? 'bg-cyan-400' : 'bg-blue-500'}`}></span>
            <span className={`relative inline-flex rounded-full h-2 w-2 ${isDark ? 'bg-cyan-500' : 'bg-blue-600'}`}></span>
          </span>
          AgentForge Engine v2
        </div>

        {/* Hero Title */}
        <h1 className={`text-4xl sm:text-6xl font-extrabold tracking-tight mb-4 select-none transition-all duration-300`}>
          Build complete projects with{' '}
          <span className={`bg-clip-text text-transparent bg-gradient-to-r ${
            isDark ? 'from-cyan-400 via-purple-400 to-pink-400' : 'from-blue-600 via-purple-600 to-indigo-600'
          }`}>
            Multi-Agent Teams
          </span>
        </h1>

        {/* Subtitle */}
        <p className={`text-lg sm:text-xl max-w-xl mx-auto mb-10 transition-colors duration-300 ${
          isDark ? 'text-slate-400' : 'text-slate-600'
        }`}>
          Describe your application idea. A specialized swarm of AI agents will plan, architect, write, review, and assemble your code in real-time.
        </p>

        {/* Prompt Input Form */}
        <form 
          onSubmit={handleSubmit}
          className={`w-full max-w-2xl rounded-2xl p-2.5 border backdrop-blur-xl shadow-2xl transition-all duration-300 ${
            isDark 
              ? 'bg-slate-950/70 border-slate-800 shadow-purple-950/20 focus-within:border-cyan-500/50 focus-within:shadow-cyan-950/30' 
              : 'bg-white/95 border-slate-200 shadow-slate-200 focus-within:border-blue-500/50 focus-within:shadow-blue-500/10'
          }`}
        >
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. A gorgeous smart calculator app with full neon light styling..."
              className={`flex-1 px-5 py-4 text-base rounded-xl border-0 focus:ring-0 focus:outline-none transition-all duration-200 ${
                isDark 
                  ? 'bg-slate-900/40 text-slate-100 placeholder-slate-500' 
                  : 'bg-slate-100/55 text-slate-800 placeholder-slate-400'
              }`}
            />
            <button
              type="submit"
              disabled={!prompt.trim()}
              className={`px-7 py-4 rounded-xl font-bold tracking-wide transition-all shadow-md active:scale-[0.98] ${
                prompt.trim()
                  ? isDark
                    ? 'bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-slate-950 cursor-pointer shadow-cyan-500/20'
                    : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white cursor-pointer shadow-blue-500/20'
                  : 'bg-slate-500/20 text-slate-400 cursor-not-allowed'
              }`}
            >
              Forge App
            </button>
          </div>
        </form>

        {/* Swarm Pillars Pills */}
        <div className="flex flex-wrap justify-center gap-3 mt-12 opacity-80">
          {[
            { label: 'Planner', emoji: '🧠' },
            { label: 'Architect', emoji: '🏗️' },
            { label: 'Coder', emoji: '💻' },
            { label: 'Critic', emoji: '🔍' },
            { label: 'Reviewer', emoji: '✅' },
            { label: 'Writer', emoji: '📝' },
            { label: 'Terminal', emoji: '⚡' },
          ].map((pill, idx) => (
            <div 
              key={pill.label}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-sm font-medium transition-all ${
                isDark 
                  ? 'bg-slate-900/40 border-slate-800 text-slate-300 hover:border-slate-700' 
                  : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 shadow-sm'
              }`}
              style={{
                animation: 'fadeUp 0.6s ease-out both',
                animationDelay: `${0.2 + idx * 0.1}s`,
              }}
            >
              <span>{pill.emoji}</span>
              <span>{pill.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
