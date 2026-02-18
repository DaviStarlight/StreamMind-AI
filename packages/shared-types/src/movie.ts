import { z } from 'zod';

// ─── Schemas ─────────────────────────────────

/**
 * Media type — movie or tv series.
 */
export const MediaTypeEnum = z.enum(['movie', 'tv']);
export type MediaType = z.infer<typeof MediaTypeEnum>;

/**
 * Genre schema — normalized genre representation.
 */
export const GenreSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
});

/**
 * Movie schema — normalized movie entity sourced from TMDB.
 * All movie data flowing through the system MUST conform to this shape.
 */
export const MovieSchema = z.object({
  /** Internal TMDB ID used as the canonical identifier. */
  id: z.number().int().positive(),

  /** Media type — 'movie' or 'tv'. */
  mediaType: MediaTypeEnum.default('movie'),

  /** Title (movie title or TV series name). */
  title: z.string().min(1),

  /** Localized title (falls back to original). */
  localizedTitle: z.string().optional(),

  /** Short plot summary. */
  overview: z.string(),

  /** Release date / first air date in ISO 8601 format (YYYY-MM-DD). */
  releaseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD format'),

  /** TMDB poster path (relative). */
  posterPath: z.string().nullable(),

  /** TMDB backdrop path (relative). */
  backdropPath: z.string().nullable(),

  /** Vote average (0-10 scale). */
  voteAverage: z.number().min(0).max(10),

  /** Total vote count. */
  voteCount: z.number().int().min(0),

  /** Popularity score from TMDB. */
  popularity: z.number().min(0),

  /** Associated genres. */
  genres: z.array(GenreSchema),

  /** Original language code (ISO 639-1). */
  originalLanguage: z.string().length(2),

  /** Whether the content is for adults only. */
  adult: z.boolean(),
});

/**
 * Compact movie reference — used in LLM responses to minimize token usage.
 * Contains only the fields necessary for validation.
 */
export const MovieReferenceSchema = z.object({
  id: z.number().int().positive(),
  title: z.string().min(1),
  mediaType: MediaTypeEnum.default('movie'),
});

// ─── Types ───────────────────────────────────

export type Genre = z.infer<typeof GenreSchema>;
export type Movie = z.infer<typeof MovieSchema>;
export type MovieReference = z.infer<typeof MovieReferenceSchema>;
