// ================================================================
// AgentForge — FileTree (v2)
// Displays generating files grouped by folder. Supports clicking files
// to open them in the Monaco editor and switches layout styles by theme.
// ================================================================
'use client';

import React from 'react';
import type { FileInfo } from './hooks/useAgentStream';

const LANG_COLORS: Record<string, string> = {
  typescript:  'text-blue-500 dark:text-blue-400',
  javascript:  'text-yellow-600 dark:text-yellow-400',
  json:        'text-amber-600 dark:text-amber-400',
  markdown:    'text-green-600 dark:text-green-400',
  html:        'text-orange-600 dark:text-orange-400',
  css:         'text-pink-600 dark:text-pink-400',
  yaml:        'text-purple-650 dark:text-purple-400',
  env:         'text-teal-600 dark:text-teal-400',
  other:       'text-slate-600 dark:text-slate-400',
  '':          'text-slate-600 dark:text-slate-400',
};

const LANG_ICONS: Record<string, string> = {
  typescript:  '🔷',
  javascript:  '🟡',
  json:        '📋',
  markdown:    '📄',
  html:        '🌐',
  css:         '🎨',
  yaml:        '⚙️',
  env:         '🔑',
  other:       '📄',
  '':          '📄',
};

interface FileTreeProps {
  files: FileInfo[];
  activeFilePath?: string | null;
  onSelectFile?: (path: string) => void;
  theme?: 'light' | 'dark';
}

export function FileTree({ files, activeFilePath, onSelectFile, theme = 'dark' }: FileTreeProps) {
  const isDark = theme === 'dark';

  if (files.length === 0) {
    return (
      <div className={`flex flex-col items-center justify-center h-full min-h-[150px] gap-3 select-none ${
        isDark ? 'text-slate-600' : 'text-slate-400'
      }`}>
        <span className="text-3xl">📁</span>
        <p className="text-xs font-semibold">Workspace files will appear here...</p>
      </div>
    );
  }

  // Group files by directory
  const grouped = new Map<string, FileInfo[]>();
  for (const file of files) {
    const parts = file.path.split('/');
    const dir   = parts.length > 1 ? parts.slice(0, -1).join('/') : '.';
    if (!grouped.has(dir)) grouped.set(dir, []);
    grouped.get(dir)!.push(file);
  }

  return (
    <div className={`flex flex-col gap-1 font-mono text-xs select-none ${
      isDark ? 'text-slate-300' : 'text-slate-700'
    }`}>
      {Array.from(grouped.entries()).map(([dir, dirFiles]) => (
        <div key={dir}>
          {/* Directory label */}
          {dir !== '.' && (
            <div className={`flex items-center gap-1.5 py-1.5 px-1.5 font-bold ${
              isDark ? 'text-slate-500' : 'text-slate-450'
            }`}>
              <span>📂</span>
              <span>{dir}/</span>
            </div>
          )}

          {/* Files List */}
          <div className="space-y-0.5">
            {dirFiles.map((file, i) => {
              const fileName = file.path.split('/').pop() ?? file.path;
              const indent   = dir !== '.' ? 'ml-5' : 'ml-1';
              const isActive = activeFilePath === file.path;

              return (
                <div
                  key={file.path}
                  onClick={() => onSelectFile && onSelectFile(file.path)}
                  className={`
                    flex items-center gap-2 py-1.5 px-2.5 rounded-lg border cursor-pointer transition-all duration-150
                    ${indent}
                    ${isActive
                      ? isDark
                        ? 'bg-slate-900 border-slate-800 text-cyan-400'
                        : 'bg-blue-50 border-blue-100 text-blue-700 font-semibold'
                      : isDark
                        ? 'bg-transparent border-transparent hover:bg-slate-900/50 hover:text-slate-200'
                        : 'bg-transparent border-transparent hover:bg-slate-50 hover:text-slate-900'
                    }
                    ${file.status === 'generating' ? 'bg-purple-500/5 border-purple-500/20' : ''}
                    ${file.status === 'error'      ? 'bg-rose-500/5 border-rose-500/20' : ''}
                  `}
                  style={{
                    animation: 'fadeUp 0.3s ease-out both',
                    animationDelay: `${i * 30}ms`
                  }}
                >
                  {/* Status indicator */}
                  <span className="text-[12px] flex-shrink-0 w-3 h-3 flex items-center justify-center">
                    {file.status === 'generating' && (
                      <span className="inline-block w-2.5 h-2.5 rounded-full border border-purple-400/40 border-t-purple-400 animate-spin" />
                    )}
                    {file.status === 'done'  && (
                      <span className={isActive ? 'text-cyan-400' : 'text-emerald-500'}>✓</span>
                    )}
                    {file.status === 'error' && <span className="text-rose-500 font-bold">✗</span>}
                    {file.status === 'pending' && <span className="text-slate-400">○</span>}
                  </span>

                  {/* File icon */}
                  <span className="text-xs">{LANG_ICONS[file.language] ?? '📄'}</span>

                  {/* File name */}
                  <span className={`flex-1 truncate ${LANG_COLORS[file.language] ?? ''}`}>
                    {fileName}
                  </span>

                  {/* Generating shimmer bar */}
                  {file.status === 'generating' && (
                    <span className="w-12 h-1 rounded-full bg-gradient-to-r from-purple-500/40 to-pink-500/40 bg-[length:200%_100%] animate-[shimmer_1.5s_linear_infinite]" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
export default FileTree;
