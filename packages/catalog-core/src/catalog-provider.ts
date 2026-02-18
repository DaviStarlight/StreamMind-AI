import type { Movie, MovieReference } from '@streammind/shared-types';

/**
 * Abstract catalog provider interface.
 *
 * Any media data source MUST implement this interface.
 * This enables swapping TMDB for another provider
 * without changing the rest of the system.
 */
export interface CatalogProvider {
  /** Unique provider identifier. */
  readonly name: string;

  /**
   * Get popular movies for building the recommendation catalog.
   *
   * @param page - Page number (1-indexed).
   * @param language - ISO 639-1 language code.
   * @returns Array of normalized movie objects.
   */
  getPopularMovies(page: number, language: string): Promise<Movie[]>;

  /**
   * Get popular TV series for building the recommendation catalog.
   *
   * @param page - Page number (1-indexed).
   * @param language - ISO 639-1 language code.
   * @returns Array of normalized Movie objects with mediaType='tv'.
   */
  getPopularTV(page: number, language: string): Promise<Movie[]>;

  /**
   * Search movies by query string.
   *
   * @param query - Search term.
   * @param language - ISO 639-1 language code.
   * @returns Array of normalized movie objects.
   */
  searchMovies(query: string, language: string): Promise<Movie[]>;

  /**
   * Search TV series by query string.
   *
   * @param query - Search term.
   * @param language - ISO 639-1 language code.
   * @returns Array of normalized Movie objects with mediaType='tv'.
   */
  searchTV(query: string, language: string): Promise<Movie[]>;

  /**
   * Multi-search: search for both movies and TV series.
   *
   * @param query - Search term.
   * @param language - ISO 639-1 language code.
   * @returns Array of normalized Movie objects (mixed movies & TV).
   */
  searchMulti(query: string, language: string): Promise<Movie[]>;

  /**
   * Get movie details by ID.
   *
   * @param movieId - Provider-specific movie ID.
   * @param language - ISO 639-1 language code.
   * @returns Movie object or null if not found.
   */
  getMovieById(movieId: number, language: string): Promise<Movie | null>;

  /**
   * Get TV series details by ID.
   *
   * @param tvId - Provider-specific TV ID.
   * @param language - ISO 639-1 language code.
   * @returns Movie object (mediaType='tv') or null if not found.
   */
  getTVById(tvId: number, language: string): Promise<Movie | null>;

  /**
   * Get a media item by ID and type.
   */
  getMediaById(id: number, mediaType: 'movie' | 'tv', language: string): Promise<Movie | null>;

  /**
   * Get compact movie/TV references for the catalog.
   * Used to build the LLM prompt without excessive data.
   * Includes both movies and TV series.
   *
   * @param count - Number of items to fetch.
   * @param language - ISO 639-1 language code.
   * @returns Array of movie references (id + title + mediaType).
   */
  getCatalogReferences(count: number, language: string): Promise<MovieReference[]>;

  /**
   * Build a rich catalog by searching TMDB based on the user query,
   * combined with popular movies and TV series.
   * This gives the LLM a much better pool to pick from.
   *
   * @param userQuery - The user's natural language query.
   * @param count - Target number of catalog entries.
   * @param language - ISO 639-1 language code.
   * @returns Array of movie references (id + title + mediaType).
   */
  buildSmartCatalog(userQuery: string, count: number, language: string): Promise<MovieReference[]>;
}
