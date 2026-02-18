import { z } from 'zod';

// ─── Enums ───────────────────────────────────

/**
 * Supported LLM provider identifiers.
 * Designed for easy extension — add new providers here.
 */
export const LLMProviderEnum = z.enum(['openai', 'anthropic', 'google']);

// ─── Schemas ─────────────────────────────────

/**
 * Configuration for an LLM provider supplied by the user (BYOK).
 */
export const LLMProviderConfigSchema = z.object({
  /** Which provider this configuration is for. */
  provider: LLMProviderEnum,

  /** The user's API key — NEVER logged, NEVER stored server-side. */
  apiKey: z.string().min(1),

  /** Model to use (e.g., "gpt-4o", "claude-3-opus"). */
  model: z.string().min(1),

  /** Maximum tokens for the response. */
  maxTokens: z.number().int().min(100).max(8192).default(2048),

  /** Temperature (creativity). Lower = more deterministic. */
  temperature: z.number().min(0).max(2).default(0.3),

  /** Request timeout in milliseconds. */
  timeoutMs: z.number().int().min(5000).max(120000).default(30000),
});

/**
 * Raw LLM response structure expected from every provider adapter.
 * This is the INTERNAL format before Zod validation.
 */
export const RawLLMResponseSchema = z.object({
  /** Raw JSON string from the LLM. */
  content: z.string().min(1),

  /** Model that actually processed the request. */
  model: z.string().min(1),

  /** Token usage details. */
  usage: z
    .object({
      promptTokens: z.number().int().min(0),
      completionTokens: z.number().int().min(0),
      totalTokens: z.number().int().min(0),
    })
    .optional(),

  /** Provider-specific finish reason. */
  finishReason: z.string().optional(),
});

/**
 * Errors that the LLM layer can produce.
 */
export const LLMErrorCodeEnum = z.enum([
  'INVALID_API_KEY',
  'RATE_LIMITED',
  'TIMEOUT',
  'INVALID_RESPONSE',
  'VALIDATION_FAILED',
  'PROVIDER_ERROR',
  'HALLUCINATION_DETECTED',
  'MAX_RETRIES_EXCEEDED',
  'UNKNOWN',
]);

export const LLMErrorSchema = z.object({
  code: LLMErrorCodeEnum,
  message: z.string(),
  provider: LLMProviderEnum.optional(),
  retryable: z.boolean().default(false),
});

// ─── Types ───────────────────────────────────

export type LLMProviderName = z.infer<typeof LLMProviderEnum>;
export type LLMProviderConfig = z.infer<typeof LLMProviderConfigSchema>;
export type RawLLMResponse = z.infer<typeof RawLLMResponseSchema>;
export type LLMErrorCode = z.infer<typeof LLMErrorCodeEnum>;
export type LLMError = z.infer<typeof LLMErrorSchema>;
