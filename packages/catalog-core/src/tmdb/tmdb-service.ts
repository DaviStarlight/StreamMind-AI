import type { Movie, MovieReference, TMDBConfig } from '@streammind/shared-types';
import type { CatalogProvider } from '../catalog-provider';
import { MovieNormalizer } from '../normalizer';
import {
  TMDBPaginatedResponseSchema,
  TMDBPaginatedTVResponseSchema,
  TMDBPaginatedMultiResponseSchema,
  TMDBMovieDetailSchema,
  TMDBTVDetailSchema,
} from './tmdb-schemas';

/**
 * TMDB (The Movie Database) catalog provider.
 *
 * Fetches movie AND TV series data from TMDB's REST API and normalizes it
 * into the internal Movie format.
 *
 * @implements {CatalogProvider}
 */
export class TMDBService implements CatalogProvider {
  readonly name = 'tmdb';
  private readonly normalizer = new MovieNormalizer();

  constructor(private readonly config: TMDBConfig) {}

  // ─── Movies ────────────────────────────────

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

  // ─── TV Series ─────────────────────────────

  async getPopularTV(page: number = 1, language: string = 'en'): Promise<Movie[]> {
    const data = await this.fetchFromTMDB('/tv/popular', {
      page: String(page),
      language,
    });
    const parsed = TMDBPaginatedTVResponseSchema.parse(data);
    return parsed.results.map((tv) => this.normalizer.fromTMDBTVResult(tv));
  }

  async searchTV(query: string, language: string = 'en'): Promise<Movie[]> {
    const data = await this.fetchFromTMDB('/search/tv', {
      query,
      language,
      include_adult: 'false',
    });
    const parsed = TMDBPaginatedTVResponseSchema.parse(data);
    return parsed.results.map((tv) => this.normalizer.fromTMDBTVResult(tv));
  }

  async getTVById(tvId: number, language: string = 'en'): Promise<Movie | null> {
    try {
      const data = await this.fetchFromTMDB(`/tv/${tvId}`, { language });
      const parsed = TMDBTVDetailSchema.parse(data);
      return this.normalizer.fromTMDBTVDetail(parsed);
    } catch {
      return null;
    }
  }

  // ─── Multi-search ──────────────────────────

  async searchMulti(query: string, language: string = 'en'): Promise<Movie[]> {
    const data = await this.fetchFromTMDB('/search/multi', {
      query,
      language,
      include_adult: 'false',
    });
    const parsed = TMDBPaginatedMultiResponseSchema.parse(data);
    const results: Movie[] = [];
    for (const item of parsed.results) {
      const normalized = this.normalizer.fromTMDBMultiResult(item);
      if (normalized) results.push(normalized);
    }
    return results;
  }

  // ─── Unified helpers ───────────────────────

  async getMediaById(id: number, mediaType: 'movie' | 'tv', language: string = 'en'): Promise<Movie | null> {
    if (mediaType === 'tv') return this.getTVById(id, language);
    return this.getMovieById(id, language);
  }

  /**
   * Get catalog references from popular movies + popular TV.
   */
  async getCatalogReferences(count: number = 100, language: string = 'en'): Promise<MovieReference[]> {
    const movieCount = Math.ceil(count * 0.6);
    const tvCount = count - movieCount;

    const [movieRefs, tvRefs] = await Promise.all([
      this.fetchPopularRefs('movie', movieCount, language),
      this.fetchPopularRefs('tv', tvCount, language),
    ]);

    return [...movieRefs, ...tvRefs];
  }

  /**
   * Build a smart catalog that combines:
   * 1. Multi-search results based on the user query (most relevant)
   * 2. Movie search results for the query
   * 3. TV search results for the query
   * 4. Popular movies and TV as fallback padding
   *
   * This ensures the LLM has a rich, relevant pool to pick from.
   */
  async buildSmartCatalog(userQuery: string, count: number = 150, language: string = 'en'): Promise<MovieReference[]> {
    const seenIds = new Map<string, boolean>(); // "movie_123" or "tv_456"
    const refs: MovieReference[] = [];

    const addUnique = (movies: Movie[]) => {
      for (const m of movies) {
        const key = `${m.mediaType}_${m.id}`;
        if (!seenIds.has(key) && refs.length < count) {
          seenIds.set(key, true);
          refs.push({ id: m.id, title: m.title, mediaType: m.mediaType ?? 'movie' });
        }
      }
    };

    // Phase 1: Multi-search (most relevant — gets both movies & TV)
    try {
      const multiResults = await this.searchMulti(userQuery, language);
      addUnique(multiResults);
    } catch (err) {
      console.warn('[TMDBService] Multi-search failed:', err);
    }

    // Phase 2: Dedicated movie + TV search in parallel (catches more results)
    if (refs.length < count) {
      try {
        const [movieResults, tvResults] = await Promise.all([
          this.searchMovies(userQuery, language),
          this.searchTV(userQuery, language),
        ]);
        addUnique(movieResults);
        addUnique(tvResults);
      } catch (err) {
        console.warn('[TMDBService] Search failed:', err);
      }
    }

    // Phase 3: Pad with popular movies and TV if still under target
    if (refs.length < count) {
      const remaining = count - refs.length;
      const moviePages = Math.ceil((remaining * 0.6) / 20);
      const tvPages = Math.ceil((remaining * 0.4) / 20);

      const promises: Promise<Movie[]>[] = [];
      for (let p = 1; p <= moviePages; p++) promises.push(this.getPopularMovies(p, language));
      for (let p = 1; p <= tvPages; p++) promises.push(this.getPopularTV(p, language));

      const results = await Promise.allSettled(promises);
      for (const result of results) {
        if (result.status === 'fulfilled') {
          addUnique(result.value);
        }
      }
    }

    return refs;
  }

  // ─── Private Methods ────────────────────────

  private async fetchPopularRefs(
    type: 'movie' | 'tv',
    count: number,
    language: string,
  ): Promise<MovieReference[]> {
    const pagesNeeded = Math.ceil(count / 20);
    const refs: MovieReference[] = [];

    for (let page = 1; page <= pagesNeeded && refs.length < count; page++) {
      const items = type === 'tv'
        ? await this.getPopularTV(page, language)
        : await this.getPopularMovies(page, language);

      for (const item of items) {
        if (refs.length >= count) break;
        refs.push({ id: item.id, title: item.title, mediaType: type });
      }
    }

    return refs;
  }

  /**
   * Make an authenticated request to the TMDB API.
   */
  private async fetchFromTMDB(
    endpoint: string,
    params: Record<string, string> = {},
  ): Promise<unknown> {
    const url = new URL(`${this.config.baseUrl}${endpoint}`);

    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }

    // Support both JWT Bearer tokens (v4-style) and plain API keys (v3-style)
    const isBearer = this.config.apiKey.startsWith('eyJ');
    const headers: Record<string, string> = {
      Accept: 'application/json',
    };

    if (isBearer) {
      headers['Authorization'] = `Bearer ${this.config.apiKey}`;
    } else {
      url.searchParams.set('api_key', this.config.apiKey);
    }

    const response = await fetch(url.toString(), {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      throw new Error(
        `TMDB API error: ${response.status} ${response.statusText} for ${endpoint}`,
      );
    }

    return response.json();
  }
}
