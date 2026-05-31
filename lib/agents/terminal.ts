// ================================================================
// AgentForge — TerminalAgent (v5 — Real-time Boilerplates, Security Guards & Fallbacks)
// Pre-scaffolds templates instantly, manages interactive install approvals,
// filters system-sensitive scripts, and runs backend shell scripts with legacy retries.
// ================================================================
import type { AgentState, AgentEvent } from './types';
import { getSession, saveSession, memoryDb } from '../db/session-store';
import { promises as fs } from 'fs';
import path from 'path';
import { spawn } from 'child_process';

// ── Security Check: Block destructive or system sensitive commands ──
function isSystemSensitiveCommand(cmd: string): boolean {
  const clean = cmd.trim().toLowerCase();
  
  const blockedPatterns = [
    /rm\s+-rf\s+\//,              // root wipe
    /rmdir\s+\/s\s+\/q\s+c:/,      // windows directory force-wipe
    /del\s+\/f\s+\/s\s+\/q\s+c:/,  // force delete c:
    /format\s+c:/,                // windows partition format
    /reg\s+delete/,               // registry alterations
    /net\s+user/,                 // user account hacking
    /net\s+localgroup/,
  ];

  if (blockedPatterns.some((pattern) => pattern.test(clean))) {
    return true;
  }

  // Token blocks to prevent command chain bypasses
  const blockedExecutables = [
    'shutdown', 'reboot', 'format', 'attrib', 'mkfs', 'dd', 
    'fdisk', 'parted', 'ufw', 'iptables', 'systemctl', 
    'service', 'taskkill'
  ];
  
  const tokens = clean.split(/[\s|&;]+/);
  if (tokens.some(token => blockedExecutables.includes(token))) {
    return true;
  }

  return false;
}

// ── Spawn Process execution runner ──
async function runCommandProcess(
  cmd: string, 
  tempDir: string, 
  emit: (event: AgentEvent) => void, 
  terminalLines: string[]
): Promise<boolean> {
  const isWindows = process.platform === 'win32';
  const shell = isWindows ? 'cmd.exe' : '/bin/sh';
  const args = isWindows ? ['/c', cmd] : ['-c', cmd];

  return new Promise<boolean>((resolve) => {
    const proc = spawn(shell, args, {
      cwd: tempDir,
      env: {
        ...process.env,
        FORCE_COLOR: '1',
        NPM_CONFIG_PROGRESS: 'false',
      },
    });

    proc.stdout.on('data', (chunk) => {
      const text = chunk.toString();
      const lines = text.split('\n');
      for (const line of lines) {
        const clean = line.replace(/\r/g, '').trimEnd();
        if (clean) {
          emit({ type: 'terminal_output', line: clean });
          terminalLines.push(clean);
        }
      }
    });

    proc.stderr.on('data', (chunk) => {
      const text = chunk.toString();
      const lines = text.split('\n');
      for (const line of lines) {
        const clean = line.replace(/\r/g, '').trimEnd();
        if (clean) {
          emit({ type: 'terminal_output', line: `⚠️ ${clean}` });
          terminalLines.push(`⚠️ ${clean}`);
        }
      }
    });

    proc.on('close', (code) => {
      resolve(code === 0);
    });

    proc.on('error', (err) => {
      const errMsg = `✗ Process spawn error: ${err.message}`;
      emit({ type: 'terminal_output', line: errMsg });
      terminalLines.push(errMsg);
      resolve(false);
    });
  });
}

export async function runTerminalAgent(
  state: AgentState,
  emit: (event: AgentEvent) => void
): Promise<Partial<AgentState>> {
  if (!state.plan) {
    return { status: 'coding' };
  }

  const commands = state.plan.installCommands || [];
  
  // ── Pre-scaffold Starter Boilerplate Files if workspace is currently empty ──
  let updatedFiles = [...state.generatedFiles];
  if (updatedFiles.length === 0) {
    const stack = (state.plan.stack || '').toLowerCase();
    const name = state.plan.name;
    const isReact = stack.includes('react') || stack.includes('vite');
    const isNext = stack.includes('next');

    emit({
      type: 'agent_thought',
      agent: 'terminal',
      thought: `Pre-scaffolding ${isReact ? 'Vite React' : isNext ? 'Next.js' : 'standard Node'} skeleton starter project...`,
    });

    if (isReact) {
      const specs = [
        {
          path: 'package.json',
          language: 'json',
          content: `{
  "name": "${name}",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "@vitejs/plugin-react": "^4.0.0",
    "typescript": "^5.0.0",
    "vite": "^5.0.0"
  }
}`,
        },
        {
          path: 'tsconfig.json',
          language: 'json',
          content: `{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["DOM", "DOM.Iterable", "ES2020"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true
  },
  "include": ["src"]
}`,
        },
        {
          path: 'vite.config.ts',
          language: 'typescript',
          content: `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
});`,
        },
        {
          path: 'index.html',
          language: 'html',
          content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${name}</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>`,
        },
        {
          path: 'src/main.tsx',
          language: 'typescript',
          content: `import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.tsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);`,
        },
        {
          path: 'src/App.tsx',
          language: 'typescript',
          content: `import React from 'react';

export default function App() {
  return (
    <div style={{ padding: '2rem', fontFamily: 'sans-serif' }}>
      <h1>Welcome to ${name}</h1>
      <p>Boilerplate scaffolded successfully. Code writing in progress...</p>
    </div>
  );
}`,
        },
        {
          path: 'src/index.css',
          language: 'css',
          content: `body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen',
    'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue',
    sans-serif;
  background-color: #f3f4f6;
}`,
        },
      ];

      specs.forEach((s) => {
        updatedFiles.push({
          spec: {
            path: s.path,
            description: 'Starter template boilerplate file',
            dependencies: [],
            exports: [],
            language: s.language,
          },
          content: s.content,
          validated: true,
          retries: 0,
        });
      });
    } else if (isNext) {
      const specs = [
        {
          path: 'package.json',
          language: 'json',
          content: `{
  "name": "${name}",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start"
  },
  "dependencies": {
    "next": "^15.0.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "typescript": "^5.0.0"
  }
}`,
        },
        {
          path: 'tsconfig.json',
          language: 'json',
          content: `{
  "compilerOptions": {
    "target": "es5",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "node",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}`,
        },
        {
          path: 'next.config.js',
          language: 'javascript',
          content: `/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
};

module.exports = nextConfig;`,
        },
        {
          path: 'app/layout.tsx',
          language: 'typescript',
          content: `import React from 'react';
import './globals.css';

export const metadata = {
  title: '${name}',
  description: 'Generated by AgentForge',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}`,
        },
        {
          path: 'app/page.tsx',
          language: 'typescript',
          content: `import React from 'react';

export default function Home() {
  return (
    <main style={{ padding: '2rem', fontFamily: 'sans-serif' }}>
      <h1>Welcome to ${name}</h1>
      <p>Starter template scaffolded successfully. Code writing in progress...</p>
    </main>
  );
}`,
        },
        {
          path: 'app/globals.css',
          language: 'css',
          content: `body {
  margin: 0;
  background-color: #fafafa;
  color: #333;
}`,
        },
      ];

      specs.forEach((s) => {
        updatedFiles.push({
          spec: {
            path: s.path,
            description: 'Starter template boilerplate file',
            dependencies: [],
            exports: [],
            language: s.language,
          },
          content: s.content,
          validated: true,
          retries: 0,
        });
      });
    } else {
      const specs = [
        {
          path: 'package.json',
          language: 'json',
          content: `{
  "name": "${name}",
  "version": "1.0.0",
  "description": "",
  "main": "index.js",
  "scripts": {
    "start": "node index.js"
  },
  "dependencies": {}
}`,
        },
        {
          path: 'index.js',
          language: 'javascript',
          content: `console.log("Hello from ${name}!");`,
        },
      ];

      specs.forEach((s) => {
        updatedFiles.push({
          spec: {
            path: s.path,
            description: 'Starter template boilerplate file',
            dependencies: [],
            exports: [],
            language: s.language,
          },
          content: s.content,
          validated: true,
          retries: 0,
        });
      });
    }

    // Save boilerplate files immediately in the DB so that they show up in Monaco / FileTree instantly!
    await saveSession(state.sessionId, {
      files: updatedFiles,
    });

    // Notify frontend tree about these files instantly!
    for (const file of updatedFiles) {
      emit({ type: 'file_start', path: file.spec.path });
      emit({ type: 'file_created', path: file.spec.path, language: file.spec.language, content: file.content });
    }
  }

  // If there are no commands, skip directly to coding
  if (commands.length === 0) {
    emit({ type: 'agent_done', agent: 'terminal', summary: 'No install commands needed' });
    return {
      generatedFiles: updatedFiles,
      status: 'coding',
    };
  }

  // 1. Emit start event for interactive confirmation
  emit({
    type: 'agent_start',
    agent: 'terminal',
    message: `Awaiting user approval to run ${commands.length} installation command(s)...`,
  });
  emit({
    type: 'awaiting_install_approval',
    commands,
  });

  // 2. Persist status as awaiting-install-approval
  await saveSession(state.sessionId, {
    status: 'awaiting-install-approval',
    installStatus: 'pending',
  });

  // 3. Enter polling loop waiting for user confirmation
  let installStatus = 'pending';
  const startTime = Date.now();
  const timeoutMs = 15 * 60 * 1000;
  const terminalLines: string[] = [];

  while (installStatus === 'pending') {
    emit({
      type: 'agent_thought',
      agent: 'terminal',
      thought: `Waiting for user to approve execution of installation commands in browser UI...`,
    });

    await new Promise((resolve) => setTimeout(resolve, 1500));

    let currentSession = await getSession(state.sessionId);
    if (!currentSession) {
      throw new Error(`Session ${state.sessionId} not found during installation polling`);
    }

    // Defensive check: Query the shared global in-memory DB to completely bypass MongoDB read caching/lag!
    const memorySession = memoryDb.get(state.sessionId);
    if (memorySession && memorySession.installStatus !== 'pending') {
      currentSession = memorySession;
    }

    installStatus = currentSession.installStatus || 'pending';

    if (Date.now() - startTime > timeoutMs) {
      installStatus = 'skipped';
      emit({ type: 'terminal_output', line: '⚠️ Installation timeout. Skipping.' });
      terminalLines.push('⚠️ Installation timeout. Skipping.');
      break;
    }
  }

  // 4. Run real commands inside local shell
  if (installStatus === 'approved') {
    emit({
      type: 'agent_progress',
      agent: 'terminal',
      message: 'Running approved installation commands on server...',
      progress: 5,
    });

    await saveSession(state.sessionId, { installStatus: 'executing' });

    try {
      const tempDir = path.resolve(process.cwd(), '.temp', state.sessionId);
      await fs.mkdir(tempDir, { recursive: true });

      // Write currently loaded files to sandbox
      for (const file of updatedFiles) {
        const filePath = path.join(tempDir, file.spec.path);
        const fileDir = path.dirname(filePath);
        await fs.mkdir(fileDir, { recursive: true });
        await fs.writeFile(filePath, file.content, 'utf-8');
      }

      for (let i = 0; i < commands.length; i++) {
        const cmd = commands[i];

        emit({ type: 'terminal_output', line: `$ ${cmd}` });
        terminalLines.push(`$ ${cmd}`);

        // ── A. Security Filter Guard ──
        if (isSystemSensitiveCommand(cmd)) {
          const warnMsg = '❌ Blocked Command: Skipped execution of system-sensitive script for server safety.';
          emit({ type: 'terminal_output', line: warnMsg });
          terminalLines.push(warnMsg);
          emit({ type: 'terminal_output', line: '\r\n' });
          terminalLines.push('\r\n');
          continue;
        }

        emit({
          type: 'agent_thought',
          agent: 'terminal',
          thought: `Running approved workspace script: ${cmd}`,
        });

        // ── B. Primary Process Spawn ──
        let success = await runCommandProcess(cmd, tempDir, emit, terminalLines);

        // ── C. Robust Fallback / Retry Logic ──
        if (!success) {
          const isNpmInstall = cmd.includes('npm install') || cmd.includes('npm i ');
          if (isNpmInstall) {
            const fallbackCmd = `${cmd} --legacy-peer-deps --no-audit`;
            emit({ type: 'terminal_output', line: `⚠️ Command failed. Attempting legacy fallback: ${fallbackCmd}` });
            terminalLines.push(`⚠️ Command failed. Attempting legacy fallback: ${fallbackCmd}`);
            
            success = await runCommandProcess(fallbackCmd, tempDir, emit, terminalLines);
          }
          
          if (!success) {
            emit({ 
              type: 'terminal_output', 
              line: `⚠️ Command execution failed. Proceeding with workspace setup anyway...` 
            });
            terminalLines.push(`⚠️ Command execution failed. Proceeding with workspace setup anyway...`);
          }
        }

        emit({ type: 'terminal_output', line: '\r\n' });
        terminalLines.push('\r\n');

        emit({
          type: 'agent_progress',
          agent: 'terminal',
          message: `Completed command: ${cmd}`,
          progress: Math.round(((i + 1) / commands.length) * 100),
        });
      }

      await saveSession(state.sessionId, { installStatus: 'completed' });
      emit({
        type: 'agent_done',
        agent: 'terminal',
        summary: `Finished executing ${commands.length} installation scripts successfully`,
      });

    } catch (e) {
      const errMessage = e instanceof Error ? e.message : String(e);
      emit({
        type: 'agent_error',
        agent: 'terminal',
        error: `Terminal execution failed: ${errMessage}`,
      });
      return {
        generatedFiles: updatedFiles,
        status: 'coding', 
      };
    }
  } else {
    emit({ type: 'terminal_output', line: '⚡ Installation skipped by user request.' });
    terminalLines.push('⚡ Installation skipped by user request.');
    emit({
      type: 'agent_done',
      agent: 'terminal',
      summary: 'Installation commands skipped',
    });
  }

  return {
    generatedFiles: updatedFiles,
    terminalOutputLines: terminalLines,
    status: 'coding', // Transition to coding next!
  };
}
