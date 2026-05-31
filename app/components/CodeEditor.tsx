// ================================================================
// AgentForge — CodeEditor (v2)
// Monaco Editor wrapper with tabs, syntax highlighting, theme matching,
// and basic in-editor editing with session saving.
// ================================================================
'use client';

import React from 'react';
import Editor from '@monaco-editor/react';

interface CodeFile {
  spec: {
    path: string;
    language: string;
  };
  content: string;
}

interface CodeEditorProps {
  files: CodeFile[];
  activeFilePath: string | null;
  onSelectFile: (path: string) => void;
  onUpdateFileContent?: (path: string, content: string) => void;
  theme: 'light' | 'dark';
}

export default function CodeEditor({
  files,
  activeFilePath,
  onSelectFile,
  onUpdateFileContent,
  theme,
}: CodeEditorProps) {
  const isDark = theme === 'dark';

  const activeFile = files.find((f) => f.spec.path === activeFilePath) || files[0] || null;

  // Map file extensions to Monaco language identifiers
  const getEditorLanguage = (lang: string, path: string) => {
    if (lang) return lang.toLowerCase();
    const ext = path.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'ts':
      case 'tsx':
        return 'typescript';
      case 'js':
      case 'jsx':
        return 'javascript';
      case 'json':
        return 'json';
      case 'css':
        return 'css';
      case 'html':
        return 'html';
      case 'md':
        return 'markdown';
      default:
        return 'plaintext';
    }
  };

  // Get file name without folders for tab label
  const getFileName = (path: string) => {
    return path.split('/').pop() || path;
  };

  const handleEditorChange = (value: string | undefined) => {
    if (activeFile && onUpdateFileContent && value !== undefined) {
      onUpdateFileContent(activeFile.spec.path, value);
    }
  };

  return (
    <div className={`flex flex-col h-full rounded-xl border overflow-hidden transition-all duration-300 ${
      isDark ? 'bg-[#0f1026] border-slate-900 shadow-lg shadow-black/20' : 'bg-white border-slate-200 shadow-sm'
    }`}>
      {/* ── Editor Tabs Header ── */}
      <div className={`flex items-center gap-1.5 px-3 py-2 border-b shrink-0 overflow-x-auto scrollbar-none ${
        isDark ? 'bg-[#0b0c1e] border-slate-900' : 'bg-slate-50 border-slate-200'
      }`}>
        {files.length === 0 ? (
          <span className={`text-xs font-semibold px-2 py-1.5 ${isDark ? 'text-slate-550' : 'text-slate-400'}`}>
            No files active
          </span>
        ) : (
          files.map((file) => {
            const isActive = activeFilePath === file.spec.path;
            return (
              <button
                key={file.spec.path}
                onClick={() => onSelectFile(file.spec.path)}
                title={file.spec.path}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                  isActive
                    ? isDark
                      ? 'bg-[#151632] text-cyan-400 border border-slate-800 shadow-md'
                      : 'bg-white text-blue-600 border border-slate-200 shadow-sm'
                    : isDark
                      ? 'text-slate-450 hover:bg-slate-900/60 hover:text-slate-350'
                      : 'text-slate-650 hover:bg-slate-100 hover:text-slate-800'
                }`}
              >
                {/* File Icon Circle */}
                <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                  isActive 
                    ? isDark ? 'bg-cyan-400' : 'bg-blue-500' 
                    : isDark ? 'bg-slate-700' : 'bg-slate-300'
                }`} />
                {getFileName(file.spec.path)}
              </button>
            );
          })
        )}
      </div>

      {/* ── Monaco Editor Container ── */}
      <div className="flex-1 min-h-0 relative">
        {activeFile ? (
          <Editor
            height="100%"
            language={getEditorLanguage(activeFile.spec.language, activeFile.spec.path)}
            theme={isDark ? 'vs-dark' : 'vs'}
            value={activeFile.content}
            onChange={handleEditorChange}
            options={{
              readOnly: !onUpdateFileContent,
              fontSize: 13.5,
              fontFamily: "'JetBrains Mono', Consolas, monospace",
              minimap: { enabled: false },
              wordWrap: 'on',
              lineNumbersMinChars: 3,
              scrollBeyondLastLine: false,
              automaticLayout: true,
              padding: { top: 12, bottom: 12 },
              cursorBlinking: 'smooth',
              cursorSmoothCaretAnimation: 'on',
              scrollbar: {
                verticalScrollbarSize: 10,
                horizontalScrollbarSize: 10,
              },
            }}
            loading={
              <div className={`absolute inset-0 flex items-center justify-center text-sm font-semibold tracking-wide animate-pulse ${
                isDark ? 'bg-[#0f1026] text-cyan-400' : 'bg-white text-blue-600'
              }`}>
                Loading Code Editor...
              </div>
            }
          />
        ) : (
          <div className={`h-full flex flex-col items-center justify-center text-center p-6 ${
            isDark ? 'text-slate-550' : 'text-slate-400'
          }`}>
            <svg className="w-12 h-12 mb-3 opacity-60" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.25 9.75L16.5 12l-2.25 2.25m-4.5 0L7.5 12l2.25-2.25M6 20.25h12A2.25 2.25 0 0020.25 18V6A2.25 2.25 0 0018 3.75H6A2.25 2.25 0 003.75 6v12A2.25 2.25 0 006 20.25z" />
            </svg>
            <p className="text-sm font-semibold">Select a file from the tree to begin editing</p>
          </div>
        )}
      </div>
    </div>
  );
}
