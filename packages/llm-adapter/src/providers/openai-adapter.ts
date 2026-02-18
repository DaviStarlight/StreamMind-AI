import OpenAI from 'openai';
import type { LLMProviderConfig, RawLLMResponse } from '@streammind/shared-types';
import type { LLMProvider } from '../provider-interface';
import { LLMOrchestratorError } from '../orchestrator';

/**
 * OpenAI LLM Provider Adapter.
 *
 * Implements the LLMProvider interface for OpenAI's API.
 * Supports GPT-4o, GPT-4o-mini, and future models.
 *
 * Security:
 * - API key is passed per-request (BYOK) — never cached.
 * - Requests are scoped with timeout and max tokens.
 *
 * @implements {LLMProvider}
 */
export class OpenAIAdapter implements LLMProvider {
  readonly name = 'openai';

  /**
   * Send a completion request to OpenAI.
   *
   * @param systemPrompt - System-level instructions.
   * @param userPrompt - User's recommendation query with catalog.
   * @param config - Provider configuration (includes BYOK API key).
   * @returns Raw LLM response.
   */
  async complete(
    systemPrompt: string,
    userPrompt: string,
    config: LLMProviderConfig,
  ): Promise<RawLLMResponse> {
    // Create a NEW client per request — BYOK means no shared state
    const client = new OpenAI({
      apiKey: config.apiKey,
      timeout: config.timeoutMs,
    });

    try {
      const response = await client.chat.completions.create({
        model: config.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: config.temperature,
        max_tokens: config.maxTokens,
        response_format: { type: 'json_object' },
      });

      const choice = response.choices[0];
      if (!choice?.message?.content) {
        throw new LLMOrchestratorError(
          'OpenAI returned empty response',
          'INVALID_RESPONSE',
          true,
        );
      }

      return {
        content: choice.message.content,
        model: response.model,
        usage: response.usage
          ? {
              promptTokens: response.usage.prompt_tokens,
              completionTokens: response.usage.completion_tokens,
              totalTokens: response.usage.total_tokens,
            }
          : undefined,
        finishReason: choice.finish_reason ?? undefined,
      };
    } catch (error) {
      if (error instanceof LLMOrchestratorError) throw error;

      if (error instanceof OpenAI.AuthenticationError) {
        throw new LLMOrchestratorError('Invalid OpenAI API key', 'INVALID_API_KEY', false);
      }

      if (error instanceof OpenAI.RateLimitError) {
        throw new LLMOrchestratorError('OpenAI rate limit exceeded', 'RATE_LIMITED', true);
      }

      if (error instanceof OpenAI.APIConnectionError) {
        throw new LLMOrchestratorError('OpenAI connection timeout', 'TIMEOUT', true);
      }

      throw new LLMOrchestratorError(
        `OpenAI error: ${error instanceof Error ? error.message : 'Unknown'}`,
        'PROVIDER_ERROR',
        false,
      );
    }
  }
}
