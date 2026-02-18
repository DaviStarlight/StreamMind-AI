import type {
  RecommendationInput,
  RecommendationOutput,
  LLMProviderConfig,
  Movie,
} from '@streammind/shared-types';
import { RecommendationInputSchema } from '@streammind/shared-types';
import { LLMOrchestrator } from '@streammind/llm-adapter';
import type { CatalogProvider } from '@streammind/catalog-core';
import { InputSanitizer } from './input-sanitizer';

/**
 * Recommendation Service — the top-level business logic coordinator.
 *
 * This service ties together:
 * 1. Input sanitization (security)
 * 2. Catalog fetching (TMDB)
 * 3. LLM orchestration (OpenAI / future providers)
 * 4. Movie enrichment (full details for recommendations)
 *
 * Flow:
 *   User Query → Sanitize → Fetch Catalog → Build LLM Input → Orchestrate → Enrich → Return
 */
export class RecommendationService {
  private readonly sanitizer = new InputSanitizer();

  constructor(
    private readonly catalogProvider: CatalogProvider,
    private readonly llmOrchestrator: LLMOrchestrator,
  ) {}

  /**
   * Generate movie recommendations based on user input.
   *
   * @param query - User's natural language query.
   * @param providerConfig - BYOK LLM provider configuration.
   * @param options - Additional options.
   * @returns Validated and enriched recommendation output.
   */
  async recommend(
    query: string,
    providerConfig: LLMProviderConfig,
    options: {
      maxResults?: number;
      language?: string;
      excludeMovieIds?: number[];
      catalogSize?: number;
    } = {},
  ): Promise<{ output: RecommendationOutput; movies: Movie[] }> {
    // Step 1: Sanitize input
    const sanitizedQuery = this.sanitizer.sanitize(query);

    // Step 2: Fetch catalog references
    const catalogSize = options.catalogSize ?? 100;
    const language = options.language ?? 'en';
    const catalogRefs = await this.catalogProvider.getCatalogReferences(catalogSize, language);

    // Step 3: Build validated recommendation input
    const input: RecommendationInput = RecommendationInputSchema.parse({
      userQuery: sanitizedQuery,
      catalogMovieIds: catalogRefs.map((r) => r.id),
      excludeMovieIds: options.excludeMovieIds ?? [],
      maxResults: options.maxResults ?? 5,
      language,
    });

    // Step 4: Generate recommendations via LLM
    const output = await this.llmOrchestrator.generateRecommendations(
      input,
      catalogRefs,
      providerConfig,
    );

    // Step 5: Enrich with full movie details
    const movies = await this.enrichRecommendations(output, language);

    return { output, movies };
  }

  /**
   * Fetch full movie details for each recommendation.
   */
  private async enrichRecommendations(
    output: RecommendationOutput,
    language: string,
  ): Promise<Movie[]> {
    const moviePromises = output.recommendations.map((rec) =>
      this.catalogProvider.getMovieById(rec.movie.id, language),
    );

    const results = await Promise.allSettled(moviePromises);
    const movies: Movie[] = [];

    for (const result of results) {
      if (result.status === 'fulfilled' && result.value) {
        movies.push(result.value);
      }
    }

    return movies;
  }
}
