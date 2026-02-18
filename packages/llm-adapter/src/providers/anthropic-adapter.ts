/**
 * Anthropic LLM Provider Adapter — PLANNED.
 *
 * This adapter will implement the LLMProvider interface for
 * Anthropic's Claude API (Claude 3 Opus, Sonnet, Haiku).
 *
 * Status: TODO — Roadmap v0.2
 *
 * Implementation notes:
 * - Will use @anthropic-ai/sdk
 * - Supports JSON mode via system prompts
 * - Claude's XML-style prompting may improve structured output
 * - Consider using <result> tags for output parsing
 *
 * @see https://docs.anthropic.com/en/docs/build-with-claude
 */

// import type { LLMProviderConfig, RawLLMResponse } from '@streammind/shared-types';
// import type { LLMProvider } from '../provider-interface';
//
// export class AnthropicAdapter implements LLMProvider {
//   readonly name = 'anthropic';
//
//   async complete(
//     systemPrompt: string,
//     userPrompt: string,
//     config: LLMProviderConfig,
//   ): Promise<RawLLMResponse> {
//     throw new Error('AnthropicAdapter not yet implemented — see ROADMAP.md');
//   }
// }

export {};
