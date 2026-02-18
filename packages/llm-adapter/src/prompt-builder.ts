import type { RecommendationInput, MovieReference } from '@streammind/shared-types';

/**
 * Constructs structured prompts for LLM recommendation generation.
 *
 * Design decisions:
 * - System prompt constrains the LLM to ONLY recommend from the catalog.
 * - User prompt contains the query and catalog context.
 * - JSON output format is enforced in the system prompt.
 * - Movie/TV IDs are explicitly listed to enable hallucination detection.
 * - The LLM performs deep analysis of the user's request (genre, mood, style, themes).
 */
export class PromptBuilder {
  /**
   * Build the system prompt that constrains LLM behavior.
   */
  buildSystemPrompt(): string {
    return `You are an expert movie and TV series recommendation engine. You deeply analyze the user's request to identify key points like genre, mood, visual style, themes, directors, actors, era, pacing, and emotional tone.

STRICT RULES:
1. ONLY recommend items from the provided catalog list. Never invent or hallucinate entries.
2. Return ONLY a single valid JSON object. No markdown, no code fences, no text before or after the JSON.
3. Each recommendation MUST include a detailed, specific reason explaining WHY the user would enjoy it — reference concrete aspects (plot themes, tone, visual style, character dynamics, etc.).
4. Confidence scores must reflect genuine relevance to the user's query.
5. If you cannot find good matches in the catalog, return fewer recommendations rather than bad ones.
6. If the user's language preference is not English, write the "reason" field in that language.
7. The catalog includes both movies (mediaType: "movie") and TV series (mediaType: "tv"). Recommend BOTH when relevant.
8. Analyze the user's prompt thoroughly: identify referenced titles, genres, themes, mood, visual style, era, and any other relevant attributes. Use this analysis to find the best matches.

Required JSON output schema:
{
  "recommendations": [
    {
      "movie": {
        "id": <number — TMDB ID from the catalog>,
        "title": "<string — exact title from the catalog>",
        "mediaType": "<string — 'movie' or 'tv' exactly as in the catalog>"
      },
      "confidence": <number — 0.0 to 1.0>,
      "reason": "<string — 10 to 500 chars, detailed explanation of why this matches the user's taste>",
      "tags": ["<string — descriptive tags like 'dark', 'emotional', 'action-packed', 'family-friendly'>"]
    }
  ]
}

CRITICAL:
- Every ID, title, and mediaType MUST exactly match an entry from the provided catalog.
- Output ONLY the JSON object. Do NOT wrap it in markdown code blocks.
- The response must be parseable by JSON.parse() directly.`;
  }

  /**
   * Build the user prompt with the query and catalog context.
   */
  buildUserPrompt(input: RecommendationInput, catalogMovies: MovieReference[]): string {
    const excludeSection =
      input.excludeMovieIds.length > 0
        ? `\n\nItems to EXCLUDE (user has already seen): ${JSON.stringify(input.excludeMovieIds)}`
        : '';

    // Group catalog by media type for clarity
    const movies = catalogMovies.filter((m) => (m.mediaType ?? 'movie') === 'movie');
    const tvShows = catalogMovies.filter((m) => m.mediaType === 'tv');

    let catalogSection = '';

    if (movies.length > 0) {
      catalogSection += 'MOVIES:\n';
      catalogSection += movies
        .map((m) => `- ID: ${m.id} | Title: "${m.title}" | Type: movie`)
        .join('\n');
    }

    if (tvShows.length > 0) {
      if (catalogSection) catalogSection += '\n\n';
      catalogSection += 'TV SERIES:\n';
      catalogSection += tvShows
        .map((m) => `- ID: ${m.id} | Title: "${m.title}" | Type: tv`)
        .join('\n');
    }

    return `User query: "${input.userQuery}"

Language preference: ${input.language}
Maximum recommendations: ${input.maxResults}${excludeSection}

INSTRUCTIONS: Analyze the user's query in depth. Identify:
- Referenced titles (e.g., "like Coraline" → stop-motion, dark fairy tale, coming-of-age, fantasy-horror)
- Desired genres, themes, mood, visual style, tone, pacing
- Whether they want movies, TV series, or both
Then find the best matches from the catalog below.

Available catalog (movies & TV series):
${catalogSection}

Based on your analysis of the user's query, recommend the most relevant items from the catalog.
Return your response as valid JSON matching the required schema.`;
  }
}
