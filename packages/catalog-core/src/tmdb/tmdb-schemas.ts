import { z } from 'zod';

/**
 * Zod schemas for TMDB API response shapes.
 * Used to validate external API data before it enters our system.
 */

/** TMDB genre object. */
export const TMDBGenreSchema = z.object({
  id: z.number(),
  name: z.string(),
});

// ─── Movie schemas ───────────────────────────

/** TMDB movie result (from list endpoints). */
export const TMDBMovieResultSchema = z.object({
  id: z.number(),
  title: z.string(),
  original_title: z.string(),
  overview: z.string().default(''),
  release_date: z.string().default(''),
  poster_path: z.string().nullable().default(null),
  backdrop_path: z.string().nullable().default(null),
  vote_average: z.number().default(0),
  vote_count: z.number().default(0),
  popularity: z.number().default(0),
  genre_ids: z.array(z.number()).default([]),
  original_language: z.string().default('en'),
  adult: z.boolean().default(false),
});

/** TMDB paginated movie response wrapper. */
export const TMDBPaginatedMovieResponseSchema = z.object({
  page: z.number(),
  results: z.array(TMDBMovieResultSchema),
  total_pages: z.number(),
  total_results: z.number(),
});

/** @deprecated Use TMDBPaginatedMovieResponseSchema */
export const TMDBPaginatedResponseSchema = TMDBPaginatedMovieResponseSchema;

/** TMDB movie detail (from /movie/{id} endpoint). */
export const TMDBMovieDetailSchema = TMDBMovieResultSchema.extend({
  genres: z.array(TMDBGenreSchema).default([]),
}).omit({ genre_ids: true });

// ─── TV Series schemas ───────────────────────

/** TMDB TV result (from list endpoints). */
export const TMDBTVResultSchema = z.object({
  id: z.number(),
  name: z.string(),
  original_name: z.string().default(''),
  overview: z.string().default(''),
  first_air_date: z.string().default(''),
  poster_path: z.string().nullable().default(null),
  backdrop_path: z.string().nullable().default(null),
  vote_average: z.number().default(0),
  vote_count: z.number().default(0),
  popularity: z.number().default(0),
  genre_ids: z.array(z.number()).default([]),
  original_language: z.string().default('en'),
  origin_country: z.array(z.string()).default([]),
});

/** TMDB paginated TV response wrapper. */
export const TMDBPaginatedTVResponseSchema = z.object({
  page: z.number(),
  results: z.array(TMDBTVResultSchema),
  total_pages: z.number(),
  total_results: z.number(),
});

/** TMDB TV detail (from /tv/{id} endpoint). */
export const TMDBTVDetailSchema = TMDBTVResultSchema.extend({
  genres: z.array(TMDBGenreSchema).default([]),
  number_of_seasons: z.number().default(0),
  number_of_episodes: z.number().default(0),
  status: z.string().default(''),
}).omit({ genre_ids: true });

// ─── Multi-search schema ─────────────────────

/** TMDB multi-search result (movie or tv). */
export const TMDBMultiResultSchema = z.object({
  id: z.number(),
  media_type: z.enum(['movie', 'tv', 'person']),
  // Common fields
  overview: z.string().default(''),
  poster_path: z.string().nullable().default(null),
  backdrop_path: z.string().nullable().default(null),
  vote_average: z.number().default(0),
  vote_count: z.number().default(0),
  popularity: z.number().default(0),
  genre_ids: z.array(z.number()).default([]),
  original_language: z.string().default('en'),
  adult: z.boolean().default(false),
  // Movie fields (optional)
  title: z.string().optional(),
  original_title: z.string().optional(),
  release_date: z.string().optional(),
  // TV fields (optional)
  name: z.string().optional(),
  original_name: z.string().optional(),
  first_air_date: z.string().optional(),
});

/** TMDB paginated multi-search response. */
export const TMDBPaginatedMultiResponseSchema = z.object({
  page: z.number(),
  results: z.array(TMDBMultiResultSchema),
  total_pages: z.number(),
  total_results: z.number(),
});

// ─── Types ───────────────────────────────────

export type TMDBGenre = z.infer<typeof TMDBGenreSchema>;
export type TMDBMovieResult = z.infer<typeof TMDBMovieResultSchema>;
export type TMDBPaginatedMovieResponse = z.infer<typeof TMDBPaginatedMovieResponseSchema>;
export type TMDBPaginatedResponse = TMDBPaginatedMovieResponse;
export type TMDBMovieDetail = z.infer<typeof TMDBMovieDetailSchema>;
export type TMDBTVResult = z.infer<typeof TMDBTVResultSchema>;
export type TMDBPaginatedTVResponse = z.infer<typeof TMDBPaginatedTVResponseSchema>;
export type TMDBTVDetail = z.infer<typeof TMDBTVDetailSchema>;
export type TMDBMultiResult = z.infer<typeof TMDBMultiResultSchema>;
export type TMDBPaginatedMultiResponse = z.infer<typeof TMDBPaginatedMultiResponseSchema>;
