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

/** TMDB paginated response wrapper. */
export const TMDBPaginatedResponseSchema = z.object({
  page: z.number(),
  results: z.array(TMDBMovieResultSchema),
  total_pages: z.number(),
  total_results: z.number(),
});

/** TMDB movie detail (from /movie/{id} endpoint). */
export const TMDBMovieDetailSchema = TMDBMovieResultSchema.extend({
  genres: z.array(TMDBGenreSchema).default([]),
}).omit({ genre_ids: true });

// ─── Types ───────────────────────────────────

export type TMDBGenre = z.infer<typeof TMDBGenreSchema>;
export type TMDBMovieResult = z.infer<typeof TMDBMovieResultSchema>;
export type TMDBPaginatedResponse = z.infer<typeof TMDBPaginatedResponseSchema>;
export type TMDBMovieDetail = z.infer<typeof TMDBMovieDetailSchema>;
