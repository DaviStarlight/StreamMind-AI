import { z } from 'zod';
import type { RecommendationItem } from '@streammind/shared-types';

/**
 * Lenient raw LLM output schema — more forgiving than the strict internal schemas.
 * We relax constraints here because LLMs often deviate slightly,
 * then we normalize the data before passing it downstream.
 */
const LenientMovieRefSchema = z.object({
  id: z.number(),
  title: z.string(),
  mediaType: z.enum(['movie', 'tv']).optional().default('movie'),
});

const LenientRecommendationItemSchema = z.object({
  movie: LenientMovieRefSchema,
  confidence: z.number().min(0).max(1).catch(0.5),
  reason: z.string().catch('Recommended based on your preferences.'),
  tags: z.array(z.string()).catch([]),
});

const RawRecommendationResponseSchema = z.object({
  recommendations: z.array(LenientRecommendationItemSchema).min(1).max(20),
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
    if (!parsed) {
      console.warn('[ResponseValidator] Failed to extract valid JSON from LLM response. First 500 chars:', rawContent.slice(0, 500));
      return null;
    }

    // Step 2: Validate against Zod schema (lenient)
    const schemaResult = RawRecommendationResponseSchema.safeParse(parsed);
    if (!schemaResult.success) {
      console.warn('[ResponseValidator] Zod validation failed:', JSON.stringify(schemaResult.error.flatten()));
      
      // Last-resort: try to manually extract recommendations array
      const manualResult = this.tryManualExtract(parsed);
      if (manualResult) {
        return this.crossCheckCatalog(manualResult, validMovieIds);
      }
      return null;
    }

    // Step 3: Cross-check against catalog
    return this.crossCheckCatalog(schemaResult.data.recommendations, validMovieIds);
  }

  /**
   * Cross-check items against catalog, detecting hallucinations.
   */
  private crossCheckCatalog(
    items: Array<{ movie: { id: number; title: string; mediaType?: string }; confidence: number; reason: string; tags: string[] }>,
    validMovieIds: Set<number>,
  ): { items: RecommendationItem[]; hallucinations: number[] } {
    const hallucinations: number[] = [];
    const validItems: RecommendationItem[] = [];

    for (const item of items) {
      if (validMovieIds.has(item.movie.id)) {
        // Normalize: ensure reason meets minimum length
        const reason = item.reason && item.reason.length >= 10
          ? item.reason.slice(0, 500)
          : 'Recommended based on your preferences and taste.';
        validItems.push({
          movie: {
            id: item.movie.id,
            title: item.movie.title,
            mediaType: (item.movie.mediaType === 'tv' ? 'tv' : 'movie') as 'movie' | 'tv',
          },
          confidence: Math.max(0, Math.min(1, item.confidence ?? 0.5)),
          reason,
          tags: Array.isArray(item.tags) ? item.tags.slice(0, 5) : [],
        });
      } else {
        hallucinations.push(item.movie.id);
      }
    }

    return { items: validItems, hallucinations };
  }

  /**
   * Last-resort manual extraction when Zod validation fails.
   * Tries to find a 'recommendations' array in the parsed object.
   */
  private tryManualExtract(parsed: unknown): Array<{ movie: { id: number; title: string; mediaType?: string }; confidence: number; reason: string; tags: string[] }> | null {
    if (!parsed || typeof parsed !== 'object') return null;
    const obj = parsed as Record<string, unknown>;
    
    const recs = obj['recommendations'];
    if (!Array.isArray(recs) || recs.length === 0) return null;

    const results: Array<{ movie: { id: number; title: string; mediaType?: string }; confidence: number; reason: string; tags: string[] }> = [];

    for (const item of recs) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const movie = rec['movie'] as Record<string, unknown> | undefined;
      if (!movie || typeof movie['id'] !== 'number' || typeof movie['title'] !== 'string') continue;

      results.push({
        movie: {
          id: movie['id'] as number,
          title: movie['title'] as string,
          mediaType: (movie['mediaType'] as string) === 'tv' ? 'tv' : 'movie',
        },
        confidence: typeof rec['confidence'] === 'number' ? rec['confidence'] : 0.5,
        reason: typeof rec['reason'] === 'string' ? rec['reason'] : 'Recommended based on your preferences.',
        tags: Array.isArray(rec['tags']) ? rec['tags'].filter((t: unknown) => typeof t === 'string') : [],
      });
    }

    return results.length > 0 ? results : null;
  }

  /**
   * Safely parse JSON from LLM output.
   * Handles common LLM quirks like markdown code blocks,
   * preamble text, trailing commentary, and truncated JSON.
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

    // Try direct parse first
    try {
      return JSON.parse(cleaned);
    } catch {
      // noop, try fallbacks
    }

    // Fallback 1: Find balanced JSON object using bracket counting
    const jsonObj = this.extractBalancedJSON(cleaned);
    if (jsonObj) {
      try {
        return JSON.parse(jsonObj);
      } catch {
        // noop
      }
    }

    // Fallback 2: Try to fix truncated JSON (missing closing brackets)
    const fixed = this.tryFixTruncatedJSON(cleaned);
    if (fixed) {
      try {
        return JSON.parse(fixed);
      } catch {
        // noop
      }
    }

    return null;
  }

  /**
   * Extract a balanced JSON object by counting braces.
   * More accurate than greedy regex for nested objects.
   */
  private extractBalancedJSON(text: string): string | null {
    const startIdx = text.indexOf('{');
    if (startIdx === -1) return null;

    let depth = 0;
    let inString = false;
    let escape = false;

    for (let i = startIdx; i < text.length; i++) {
      const ch = text[i];

      if (escape) {
        escape = false;
        continue;
      }

      if (ch === '\\') {
        escape = true;
        continue;
      }

      if (ch === '"') {
        inString = !inString;
        continue;
      }

      if (inString) continue;

      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          return text.slice(startIdx, i + 1);
        }
      }
    }

    return null;
  }

  /**
   * Attempt to fix truncated JSON by closing open brackets/braces.
   * Common when LLM hits max_tokens and response is cut off.
   */
  private tryFixTruncatedJSON(text: string): string | null {
    const startIdx = text.indexOf('{');
    if (startIdx === -1) return null;

    let candidate = text.slice(startIdx);

    // Remove any trailing incomplete string/value
    // Find last complete property or array element
    const lastCompleteComma = candidate.lastIndexOf(',');
    const lastCompleteBrace = candidate.lastIndexOf('}');
    const lastCompleteBracket = candidate.lastIndexOf(']');
    const lastGood = Math.max(lastCompleteComma, lastCompleteBrace, lastCompleteBracket);
    
    if (lastGood > 0) {
      candidate = candidate.slice(0, lastGood + 1);
      // If it ends with comma, remove it
      if (candidate.endsWith(',')) {
        candidate = candidate.slice(0, -1);
      }
    }

    // Count open brackets and braces
    let braces = 0;
    let brackets = 0;
    let inStr = false;
    let esc = false;

    for (const ch of candidate) {
      if (esc) { esc = false; continue; }
      if (ch === '\\') { esc = true; continue; }
      if (ch === '"') { inStr = !inStr; continue; }
      if (inStr) continue;
      if (ch === '{') braces++;
      else if (ch === '}') braces--;
      else if (ch === '[') brackets++;
      else if (ch === ']') brackets--;
    }

    // Close unclosed brackets/braces
    for (let i = 0; i < brackets; i++) candidate += ']';
    for (let i = 0; i < braces; i++) candidate += '}';

    return candidate;
  }
}
