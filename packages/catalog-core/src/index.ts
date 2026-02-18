/**
 * @module @streammind/catalog-core
 *
 * Catalog abstraction layer for StreamMind AI.
 *
 * Provides a provider-agnostic interface for movie catalog operations.
 * Currently implements TMDB as the primary catalog source.
 * Designed for easy extension to other providers (e.g., JustWatch, custom DB).
 */

export { TMDBService } from './tmdb/tmdb-service';
export { MovieNormalizer } from './normalizer';
export type { CatalogProvider } from './catalog-provider';
export { TMDB_IMAGE_BASE_URL, buildImageUrl } from './tmdb/tmdb-constants';
