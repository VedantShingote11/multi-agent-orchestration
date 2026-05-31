// ================================================================
// AgentForge — Mongoose Session Schema
// ================================================================
import mongoose, { Schema } from 'mongoose';

const FileSpecSchema = new Schema({
  path: { type: String, required: true },
  description: { type: String, default: '' },
  dependencies: [{ type: String }],
  exports: [{ type: String }],
  language: { type: String, default: 'plaintext' }
}, { _id: false });

const GeneratedFileSchema = new Schema({
  spec: { type: FileSpecSchema, required: true },
  content: { type: String, required: true },
  validated: { type: Boolean, default: false },
  retries: { type: Number, default: 0 },
  criticFeedback: { type: String }
}, { _id: false });

const ProjectPlanSchema = new Schema({
  name: { type: String, required: true },
  description: { type: String, default: '' },
  stack: { type: String, default: '' },
  features: [{ type: String }],
  installCommands: [{ type: String }],
  startCommand: { type: String, default: '' }
}, { _id: false });

const SessionSchema = new Schema({
  _id: { type: String, required: true }, // We'll pass a nanoid as the string ID
  name: { type: String, required: true },
  prompt: { type: String, required: true },
  status: { 
    type: String, 
    enum: ['idle', 'planning', 'architecting', 'coding', 'criticizing', 'reviewing', 'writing', 'running-terminal', 'awaiting-install-approval', 'done', 'error'],
    default: 'idle' 
  },
  installStatus: {
    type: String,
    enum: ['pending', 'approved', 'skipped', 'executing', 'completed'],
    default: 'pending'
  },
  plan: { type: ProjectPlanSchema, default: null },
  files: { type: [GeneratedFileSchema], default: [] },
  terminalOutputLines: { type: [String], default: [] },
  events: { type: [Schema.Types.Mixed], default: [] },
  errorMessage: { type: String }
}, {
  timestamps: true
});

// Avoid compiling the model multiple times during Next.js hot reloads
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const Session = (mongoose.models as any).Session || mongoose.model('Session', SessionSchema);
