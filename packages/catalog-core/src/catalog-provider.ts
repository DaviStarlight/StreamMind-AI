import type { Movie, MovieReference } from '@streammind/shared-types';

/**
 * Abstract catalog provider interface.
 *
 * Any movie data source MUST implement this interface.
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
   * Search movies by query string.
   *
   * @param query - Search term.
   * @param language - ISO 639-1 language code.
   * @returns Array of normalized movie objects.
   */
  searchMovies(query: string, language: string): Promise<Movie[]>;

  /**
   * Get movie details by ID.
   *
   * @param movieId - Provider-specific movie ID.
   * @param language - ISO 639-1 language code.
   * @returns Movie object or null if not found.
   */
  getMovieById(movieId: number, language: string): Promise<Movie | null>;

  /**
   * Get compact movie references for the catalog.
   * Used to build the LLM prompt without excessive data.
   *
   * @param count - Number of movies to fetch.
   * @param language - ISO 639-1 language code.
   * @returns Array of movie references (id + title only).
   */
  getCatalogReferences(count: number, language: string): Promise<MovieReference[]>;
}
