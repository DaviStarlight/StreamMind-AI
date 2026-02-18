import { z } from 'zod';
import { RecommendationItemSchema } from '@streammind/shared-types';
import type { RecommendationItem } from '@streammind/shared-types';

/**
 * Raw LLM output schema — what we expect the JSON to look like
 * before cross-referencing with the catalog.
 */
const RawRecommendationResponseSchema = z.object({
  recommendations: z.array(RecommendationItemSchema).min(1).max(20),
});

/**
 * Validates and sanitizes LLM responses.
 *
 * Responsible for:
 * 1. Parsing raw JSON from LLM output.
 * 2. Validating against Zod schemas.
 * 3. Cross-checking movie IDs against the real catalog.
 * 4. Detecting and rejecting hallucinated movies.
 */
export class ResponseValidator {
  /**
   * Validate and sanitize the raw LLM response.
   *
   * @param rawContent - Raw JSON string from the LLM.
   * @param validMovieIds - Set of valid TMDB movie IDs from the catalog.
   * @returns Validated recommendation items, or null if validation fails.
   */
  validate(
    rawContent: string,
    validMovieIds: Set<number>,
  ): { items: RecommendationItem[]; hallucinations: number[] } | null {
    // Step 1: Parse JSON
    const parsed = this.parseJSON(rawContent);
    if (!parsed) return null;

    // Step 2: Validate against Zod schema
    const schemaResult = RawRecommendationResponseSchema.safeParse(parsed);
    if (!schemaResult.success) {
      return null;
    }

    // Step 3: Cross-check against catalog — detect hallucinations
    const hallucinations: number[] = [];
    const validItems: RecommendationItem[] = [];

    for (const item of schemaResult.data.recommendations) {
      if (validMovieIds.has(item.movie.id)) {
        validItems.push(item);
      } else {
        hallucinations.push(item.movie.id);
      }
    }

    return {
      items: validItems,
      hallucinations,
    };
  }

  /**
   * Safely parse JSON from LLM output.
   * Handles common LLM quirks like markdown code blocks.
   */
  private parseJSON(raw: string): unknown {
    // Strip markdown code fences if present
    let cleaned = raw.trim();
    if (cleaned.startsWith('```json')) {
      cleaned = cleaned.slice(7);
    } else if (cleaned.startsWith('```')) {
      cleaned = cleaned.slice(3);
    }
    if (cleaned.endsWith('```')) {
      cleaned = cleaned.slice(0, -3);
    }
    cleaned = cleaned.trim();

    try {
      return JSON.parse(cleaned);
    } catch {
      return null;
    }
  }
}
