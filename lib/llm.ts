// ================================================================
// AgentForge — LLM Singleton
// ================================================================
import { ChatOpenAI } from '@langchain/openai';

const model = process.env.OPENAI_MODEL ?? 'gpt-4o';

/**
 * Default LLM — balanced temperature for creative tasks
 */
export function getLLM(temperature = 0.2): ChatOpenAI {
  return new ChatOpenAI({
    model,
    temperature,
    apiKey: process.env.OPENAI_API_KEY,
  });
}

/**
 * Deterministic LLM — for Critic and Reviewer (no randomness)
 */
export function getDeterministicLLM(): ChatOpenAI {
  return getLLM(0);
}

/**
 * Creative LLM — for Planner (higher creativity)
 */
export function getCreativeLLM(): ChatOpenAI {
  return getLLM(0.4);
}
