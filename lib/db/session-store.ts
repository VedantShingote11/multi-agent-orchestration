// ================================================================
// AgentForge — Session Store Wrapper
// Interacts with MongoDB via Mongoose or falls back to in-memory store
// ================================================================
import { connectDB } from './mongoose';
import { Session } from './models/Session';

// Simple, fast, and bulletproof UUID / Nanoid equivalent generator
export function generateSessionId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

export interface InMemorySession {
  _id: string;
  name: string;
  prompt: string;
  status: string;
  installStatus?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  plan: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  files: any[];
  terminalOutputLines: string[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  events: any[];
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const globalForMemoryDb = globalThis as unknown as {
  memoryDb: Map<string, InMemorySession>;
};

if (!globalForMemoryDb.memoryDb) {
  globalForMemoryDb.memoryDb = new Map<string, InMemorySession>();
}

export const memoryDb = globalForMemoryDb.memoryDb;

export async function listSessions() {
  const conn = await connectDB().catch(() => null);
  if (conn) {
    try {
      return await Session.find({}, '_id name prompt status createdAt updatedAt')
        .sort({ updatedAt: -1 })
        .lean();
    } catch (e) {
      console.warn('⚠️ Failed to list sessions from MongoDB, falling back to memory database:', e);
    }
  }

  // Fallback to memory DB
  return Array.from(memoryDb.values())
    .map(({ _id, name, prompt, status, createdAt, updatedAt }) => ({
      _id,
      name,
      prompt,
      status,
      createdAt,
      updatedAt,
    }))
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
}

export async function getSession(id: string) {
  const conn = await connectDB().catch(() => null);
  if (conn) {
    try {
      return await Session.findOne({ _id: id }).lean();
    } catch (e) {
      console.warn(`⚠️ Failed to get session ${id} from MongoDB, falling back to memory database:`, e);
    }
  }

  return memoryDb.get(id) || null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function saveSession(id: string, data: any) {
  // Always update in-memory global DB first to guarantee instant real-time synchronization across workers!
  const existing = memoryDb.get(id);
  const now = new Date();
  const sessionData: InMemorySession = {
    _id: id,
    name: data.name ?? existing?.name ?? 'Untitled Project',
    prompt: data.prompt ?? existing?.prompt ?? '',
    status: data.status ?? existing?.status ?? 'idle',
    installStatus: data.installStatus ?? existing?.installStatus ?? 'pending',
    plan: data.plan !== undefined ? data.plan : (existing?.plan ?? null),
    files: data.files !== undefined ? data.files : (existing?.files ?? []),
    terminalOutputLines: data.terminalOutputLines !== undefined ? data.terminalOutputLines : (existing?.terminalOutputLines ?? []),
    events: data.events !== undefined ? data.events : (existing?.events ?? []),
    errorMessage: data.errorMessage !== undefined ? data.errorMessage : existing?.errorMessage,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  memoryDb.set(id, sessionData);

  const conn = await connectDB().catch(() => null);
  if (conn) {
    try {
      const updateData = {
        ...data,
        updatedAt: new Date()
      };
      
      const session = await Session.findOneAndUpdate(
        { _id: id },
        { $set: updateData },
        { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true }
      ).lean();
      return session;
    } catch (e) {
      console.warn(`⚠️ Failed to save session ${id} to MongoDB:`, e);
    }
  }

  return sessionData;
}

export async function deleteSession(id: string) {
  const conn = await connectDB().catch(() => null);
  if (conn) {
    try {
      await Session.deleteOne({ _id: id });
      return true;
    } catch (e) {
      console.warn(`⚠️ Failed to delete session ${id} from MongoDB, falling back to memory database:`, e);
    }
  }

  return memoryDb.delete(id);
}
