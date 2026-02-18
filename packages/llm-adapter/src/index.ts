/**
 * @module @streammind/llm-adapter
 *
 * LLM Orchestration Layer for StreamMind AI.
 *
 * Provides a provider-agnostic interface for generating movie
 * recommendations using large language models. Implements
 * dependency inversion, strict output validation, and
 * hallucination prevention.
 *
 * Architecture:
 *   LLMOrchestrator (entry point)
 *     → LLMProvider (interface — OpenAI, Anthropic, Google)
 *       → Prompt Builder (structured prompt construction)
 *         → Response Validator (Zod + catalog cross-check)
 */

export { LLMOrchestrator, LLMOrchestratorError } from './orchestrator';
export { OpenAIAdapter } from './providers/openai-adapter';
export { PromptBuilder } from './prompt-builder';
export { ResponseValidator } from './response-validator';
export type { LLMProvider } from './provider-interface';
