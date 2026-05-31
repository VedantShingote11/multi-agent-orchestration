import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import 'xterm/css/xterm.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'AgentForge — Multi-Agent Coding System',
  description:
    'Build entire software projects with an orchestrated team of AI agents. Powered by GPT-4o + LangGraph.',
  keywords: ['AI', 'coding agent', 'multi-agent', 'LangGraph', 'code generation'],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body
        style={{
          fontFamily: 'var(--font-inter), Inter, system-ui, sans-serif',
          position: 'relative',
        }}
      >
        {children}
      </body>
    </html>
  );
}
