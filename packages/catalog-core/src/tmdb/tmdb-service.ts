import type { Movie, MovieReference, TMDBConfig } from '@streammind/shared-types';
import type { CatalogProvider } from '../catalog-provider';
import { MovieNormalizer } from '../normalizer';
import { TMDBPaginatedResponseSchema, TMDBMovieDetailSchema } from './tmdb-schemas';

/**
 * TMDB (The Movie Database) catalog provider.
 *
 * Fetches movie data from TMDB's REST API and normalizes it
 * into the internal Movie format.
 *
 * Design decisions:
 * - Uses fetch() for HTTP — no extra HTTP library needed.
 * - Validates all TMDB responses with Zod before processing.
 * - Normalizes data at the boundary (adapter pattern).
 * - Caching-ready structure (wrap with a cache decorator later).
 *
 * @implements {CatalogProvider}
 */
export class TMDBService implements CatalogProvider {
  readonly name = 'tmdb';
  private readonly normalizer = new MovieNormalizer();

  constructor(private readonly config: TMDBConfig) {}

  async getPopularMovies(page: number = 1, language: string = 'en'): Promise<Movie[]> {
    const data = await this.fetchFromTMDB('/movie/popular', {
      page: String(page),
      language,
    });

    const parsed = TMDBPaginatedResponseSchema.parse(data);
    return parsed.results.map((m) => this.normalizer.fromTMDBResult(m));
  }

  async searchMovies(query: string, language: string = 'en'): Promise<Movie[]> {
    const data = await this.fetchFromTMDB('/search/movie', {
      query,
      language,
      include_adult: 'false',
    });

    const parsed = TMDBPaginatedResponseSchema.parse(data);
    return parsed.results.map((m) => this.normalizer.fromTMDBResult(m));
  }

  async getMovieById(movieId: number, language: string = 'en'): Promise<Movie | null> {
    try {
      const data = await this.fetchFromTMDB(`/movie/${movieId}`, { language });
      const parsed = TMDBMovieDetailSchema.parse(data);

      return this.normalizer.fromTMDBDetail(parsed);
    } catch {
      return null;
    }
  }

  async getCatalogReferences(count: number = 100, language: string = 'en'): Promise<MovieReference[]> {
    const pagesNeeded = Math.ceil(count / 20); // TMDB returns 20 per page
    const references: MovieReference[] = [];

    for (let page = 1; page <= pagesNeeded && references.length < count; page++) {
      const movies = await this.getPopularMovies(page, language);
      for (const movie of movies) {
        if (references.length >= count) break;
        references.push({ id: movie.id, title: movie.title });
      }
    }

    return references;
  }

  // ─── Private Methods ────────────────────────

  /**
   * Make an authenticated request to the TMDB API.
   *
   * @param endpoint - TMDB API endpoint (e.g., '/movie/popular').
   * @param params - Query parameters.
   * @returns Parsed JSON response.
   */
  private async fetchFromTMDB(
    endpoint: string,
    params: Record<string, string> = {},
  ): Promise<unknown> {
    const url = new URL(`${this.config.baseUrl}${endpoint}`);
    url.searchParams.set('api_key', this.config.apiKey);

    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(
        `TMDB API error: ${response.status} ${response.statusText} for ${endpoint}`,
      );
    }

    return response.json();
  }
}
