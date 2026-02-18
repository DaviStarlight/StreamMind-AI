/**
 * Google DeepMind LLM Provider Adapter — PLANNED.
 *
 * This adapter will implement the LLMProvider interface for
 * Google's Gemini API (Gemini Pro, Gemini Ultra).
 *
 * Status: TODO — Roadmap v0.2
 *
 * Implementation notes:
 * - Will use @google/generative-ai SDK
 * - Native JSON mode support via responseMimeType
 * - Structured output via responseSchema parameter
 * - Consider grounding with Google Search for metadata enrichment
 *
 * @see https://ai.google.dev/docs
 */

// import type { LLMProviderConfig, RawLLMResponse } from '@streammind/shared-types';
// import type { LLMProvider } from '../provider-interface';
//
// export class GoogleAdapter implements LLMProvider {
//   readonly name = 'google';
//
//   async complete(
//     systemPrompt: string,
//     userPrompt: string,
//     config: LLMProviderConfig,
//   ): Promise<RawLLMResponse> {
//     throw new Error('GoogleAdapter not yet implemented — see ROADMAP.md');
//   }
// }

export {};
