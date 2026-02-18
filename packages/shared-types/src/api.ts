import { z } from 'zod';
import { RecommendationOutputSchema } from './recommendation';

// ─── API Request Schemas ─────────────────────

/**
 * Request body for the /recommend endpoint.
 */
export const RecommendRequestSchema = z.object({
  /** User's natural language query. */
  query: z.string().min(1).max(2000),

  /** LLM provider to use. */
  provider: z.enum(['openai', 'anthropic', 'google']),

  /** User's API key (BYOK). Passed per-request, never stored. */
  apiKey: z.string().min(1),

  /** Model identifier. */
  model: z.string().min(1).default('gpt-4o-mini'),

  /** Max recommendations to return. */
  maxResults: z.number().int().min(1).max(20).default(5),

  /** Language for results (ISO 639-1 or BCP-47). */
  language: z.string().min(2).max(5).default('en'),

  /** Movie IDs the user has already seen. */
  excludeMovieIds: z.array(z.number().int().positive()).default([]),
});

// ─── API Response Schemas ────────────────────

/**
 * Successful API response wrapper.
 */
export const ApiSuccessResponseSchema = <T extends z.ZodTypeAny>(dataSchema: T) =>
  z.object({
    success: z.literal(true),
    data: dataSchema,
    meta: z
      .object({
        requestId: z.string().uuid(),
        timestamp: z.string().datetime(),
        processingTimeMs: z.number().int().min(0),
      })
      .optional(),
  });

/**
 * Error API response wrapper.
 */
export const ApiErrorResponseSchema = z.object({
  success: z.literal(false),
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().optional(),
  }),
  meta: z
    .object({
      requestId: z.string().uuid(),
      timestamp: z.string().datetime(),
    })
    .optional(),
});

/** Concrete recommendation success response. */
export const RecommendResponseSchema = ApiSuccessResponseSchema(RecommendationOutputSchema);

/**
 * Health check response.
 */
export const HealthCheckResponseSchema = z.object({
  status: z.enum(['healthy', 'degraded', 'unhealthy']),
  version: z.string(),
  uptime: z.number(),
  services: z.record(z.string(), z.enum(['up', 'down', 'unknown'])),
});

// ─── Types ───────────────────────────────────

export type RecommendRequest = z.infer<typeof RecommendRequestSchema>;
export type ApiErrorResponse = z.infer<typeof ApiErrorResponseSchema>;
export type RecommendResponse = z.infer<typeof RecommendResponseSchema>;
export type HealthCheckResponse = z.infer<typeof HealthCheckResponseSchema>;
export type { LLMError } from './llm';
