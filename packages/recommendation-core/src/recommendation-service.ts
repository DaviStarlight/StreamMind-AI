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
 * 2. Smart catalog building (TMDB search + popular, movies + TV)
 * 3. LLM orchestration (OpenAI / future providers)
 * 4. Media enrichment (full details for recommendations)
 *
 * Flow:
 *   User Query → Sanitize → Build Smart Catalog → Build LLM Input → Orchestrate → Enrich → Return
 */
export class RecommendationService {
  private readonly sanitizer = new InputSanitizer();

  constructor(
    private readonly catalogProvider: CatalogProvider,
    private readonly llmOrchestrator: LLMOrchestrator,
  ) {}

  /**
   * Generate movie & TV recommendations based on user input.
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

    // Step 2: Build a smart catalog using query-based search + popular items
    const catalogSize = options.catalogSize ?? 80;
    const language = options.language ?? 'en';

    // Use buildSmartCatalog for query-relevant results + popular padding
    const catalogRefs = await this.catalogProvider.buildSmartCatalog(
      sanitizedQuery,
      catalogSize,
      language,
    );

    // Step 3: Build validated recommendation input
    const input: RecommendationInput = RecommendationInputSchema.parse({
      userQuery: sanitizedQuery,
      catalogMovieIds: catalogRefs.map((r) => r.id),
      excludeMovieIds: options.excludeMovieIds ?? [],
      maxResults: options.maxResults ?? 5,
      language,
    });

    // Step 4: Generate recommendations via LLM (catalog refs include mediaType)
    const output = await this.llmOrchestrator.generateRecommendations(
      input,
      catalogRefs,
      providerConfig,
    );

    // Step 5: Enrich with full details (respects mediaType for TV vs movie)
    const movies = await this.enrichRecommendations(output, catalogRefs, language);

    return { output, movies };
  }

  /**
   * Fetch full movie/TV details for each recommendation.
   * Uses mediaType from the recommendation to call the right TMDB endpoint.
   */
  private async enrichRecommendations(
    output: RecommendationOutput,
    catalogRefs: { id: number; title: string; mediaType?: string }[],
    language: string,
  ): Promise<Movie[]> {
    // Build a lookup for mediaType from catalog refs
    const refMap = new Map(catalogRefs.map((r) => [r.id, r.mediaType ?? 'movie']));

    const promises = output.recommendations.map((rec) => {
      const mediaType = (rec.movie as { mediaType?: string }).mediaType ?? refMap.get(rec.movie.id) ?? 'movie';
      return this.catalogProvider.getMediaById(
        rec.movie.id,
        mediaType as 'movie' | 'tv',
        language,
      );
    });

    const results = await Promise.allSettled(promises);
    const movies: Movie[] = [];

    for (const result of results) {
      if (result.status === 'fulfilled' && result.value) {
        movies.push(result.value);
      }
    }

    return movies;
  }
}
