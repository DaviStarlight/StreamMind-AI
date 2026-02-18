import type { RecommendationInput, MovieReference } from '@streammind/shared-types';

/**
 * Constructs structured prompts for LLM recommendation generation.
 *
 * Design decisions:
 * - System prompt constrains the LLM to ONLY recommend from the catalog.
 * - User prompt contains the query and catalog context.
 * - JSON output format is enforced in the system prompt.
 * - Movie IDs are explicitly listed to enable hallucination detection.
 */
export class PromptBuilder {
  /**
   * Build the system prompt that constrains LLM behavior.
   * This prompt enforces:
   * 1. JSON-only output
   * 2. Catalog-constrained recommendations
   * 3. Structured reasoning
   */
  buildSystemPrompt(): string {
    return `You are a movie recommendation expert. You MUST follow these rules strictly:

1. ONLY recommend movies from the provided catalog list. Never invent or hallucinate movies.
2. Return ONLY valid JSON matching the exact schema below. No markdown, no explanations outside JSON.
3. Each recommendation MUST include a clear, specific reason explaining WHY the user would enjoy it.
4. Confidence scores must reflect genuine relevance to the user's query.
5. If you cannot find good matches in the catalog, return fewer recommendations rather than bad ones.

Required JSON output schema:
{
  "recommendations": [
    {
      "movie": {
        "id": <number — TMDB movie ID from the catalog>,
        "title": "<string — exact movie title from the catalog>"
      },
      "confidence": <number — 0.0 to 1.0>,
      "reason": "<string — 10 to 500 chars explaining why this movie matches>",
      "tags": ["<string>"] // max 5 tags describing recommendation angle
    }
  ]
}

CRITICAL: Every movie ID and title MUST exactly match an entry from the provided catalog.
If you reference a movie not in the catalog, your response will be rejected.`;
  }

  /**
   * Build the user prompt with the query and catalog context.
   *
   * @param input - Recommendation input containing query and catalog.
   * @param catalogMovies - Full list of available movies for the LLM to choose from.
   */
  buildUserPrompt(input: RecommendationInput, catalogMovies: MovieReference[]): string {
    const excludeSection =
      input.excludeMovieIds.length > 0
        ? `\n\nMovies to EXCLUDE (user has already seen): ${JSON.stringify(input.excludeMovieIds)}`
        : '';

    const catalogSection = catalogMovies
      .map((m) => `- ID: ${m.id} | Title: "${m.title}"`)
      .join('\n');

    return `User query: "${input.userQuery}"

Language preference: ${input.language}
Maximum recommendations: ${input.maxResults}${excludeSection}

Available movie catalog:
${catalogSection}

Based on the user's query, recommend the most relevant movies from the catalog above.
Return your response as valid JSON matching the required schema.`;
  }
}
