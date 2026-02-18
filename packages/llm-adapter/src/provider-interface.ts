import type { LLMProviderConfig, RawLLMResponse } from '@streammind/shared-types';

/**
 * Abstract LLM provider interface.
 *
 * Every LLM provider (OpenAI, Anthropic, Google) MUST implement
 * this interface. This is the dependency inversion boundary —
 * the orchestrator depends on abstractions, not concretions.
 *
 * @example
 * ```ts
 * class OpenAIAdapter implements LLMProvider {
 *   async complete(prompt, systemPrompt, config) { ... }
 * }
 * ```
 */
export interface LLMProvider {
  /** Unique provider identifier. */
  readonly name: string;

  /**
   * Send a prompt to the LLM and receive a raw response.
   *
   * @param prompt - The user-facing prompt (movie recommendation request).
   * @param systemPrompt - System-level instructions constraining LLM behavior.
   * @param config - Provider-specific configuration (API key, model, etc.).
   * @returns Raw LLM response containing the content string.
   * @throws LLMError if the provider call fails.
   */
  complete(
    prompt: string,
    systemPrompt: string,
    config: LLMProviderConfig,
  ): Promise<RawLLMResponse>;
}
