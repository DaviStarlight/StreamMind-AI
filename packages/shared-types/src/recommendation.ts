import { z } from 'zod';
import { MovieReferenceSchema } from './movie';

// ─── Schemas ─────────────────────────────────

/**
 * A single recommendation item returned by the LLM.
 * Each item MUST reference a valid movie from the catalog.
 */
export const RecommendationItemSchema = z.object({
  /** Reference to the recommended movie (must exist in catalog). */
  movie: MovieReferenceSchema,

  /** Confidence score (0.0 to 1.0) assigned by the LLM. */
  confidence: z.number().min(0).max(1),

  /** Human-readable explanation of WHY this movie was recommended. */
  reason: z.string().min(10).max(500),

  /** Tags that describe the recommendation angle. */
  tags: z.array(z.string()).max(5).default([]),
});

/**
 * Input sent to the LLM for recommendation generation.
 */
export const RecommendationInputSchema = z.object({
  /** User's natural language query or preference description. */
  userQuery: z.string().min(1).max(2000),

  /** IDs of movies available in the catalog (constrains the LLM). */
  catalogMovieIds: z.array(z.number().int().positive()).min(1),

  /** Optional: movies the user has already seen (to exclude). */
  excludeMovieIds: z.array(z.number().int().positive()).default([]),

  /** Maximum number of recommendations to return. */
  maxResults: z.number().int().min(1).max(20).default(5),

  /** Optional user language preference (ISO 639-1 or BCP-47 tag). */
  language: z.string().min(2).max(5).default('en'),
});

/**
 * Validated output from the LLM after recommendation generation.
 * Every movie referenced here MUST exist in the provided catalog.
 */
export const RecommendationOutputSchema = z.object({
  /** List of recommended movies with explanations. */
  recommendations: z.array(RecommendationItemSchema).min(1).max(20),

  /** LLM provider that generated the recommendations. */
  provider: z.string().min(1),

  /** Model identifier used. */
  model: z.string().min(1),

  /** Total processing time in milliseconds. */
  processingTimeMs: z.number().int().min(0),

  /** Number of tokens consumed (if available). */
  tokensUsed: z.number().int().min(0).optional(),
});

// ─── Types ───────────────────────────────────

export type RecommendationItem = z.infer<typeof RecommendationItemSchema>;
export type RecommendationInput = z.infer<typeof RecommendationInputSchema>;
export type RecommendationOutput = z.infer<typeof RecommendationOutputSchema>;
