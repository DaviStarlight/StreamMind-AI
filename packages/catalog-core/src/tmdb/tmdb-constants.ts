/**
 * TMDB configuration constants.
 */

/** Base URL for TMDB image assets. */
export const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';

/** Available poster sizes on TMDB. */
export const POSTER_SIZES = ['w92', 'w154', 'w185', 'w342', 'w500', 'w780', 'original'] as const;

/** Available backdrop sizes on TMDB. */
export const BACKDROP_SIZES = ['w300', 'w780', 'w1280', 'original'] as const;

export type PosterSize = (typeof POSTER_SIZES)[number];
export type BackdropSize = (typeof BACKDROP_SIZES)[number];

/**
 * Build a full image URL from a TMDB path.
 *
 * @param path - Relative image path from TMDB (e.g., "/abc123.jpg").
 * @param size - Desired image size.
 * @returns Full image URL, or null if path is null.
 */
export function buildImageUrl(
  path: string | null,
  size: PosterSize | BackdropSize = 'w500',
): string | null {
  if (!path) return null;
  return `${TMDB_IMAGE_BASE_URL}/${size}${path}`;
}
