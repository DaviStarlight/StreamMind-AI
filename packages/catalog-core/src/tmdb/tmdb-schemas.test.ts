import { describe, it, expect } from 'vitest';
import {
  TMDBMovieResultSchema,
  TMDBPaginatedResponseSchema,
  TMDBMovieDetailSchema,
  TMDBGenreSchema,
} from './tmdb-schemas';

describe('TMDBGenreSchema', () => {
  it('should accept valid genre', () => {
    expect(TMDBGenreSchema.safeParse({ id: 28, name: 'Action' }).success).toBe(true);
  });
});

describe('TMDBMovieResultSchema', () => {
  const validResult = {
    id: 550,
    title: 'Fight Club',
    original_title: 'Fight Club',
    overview: 'A movie about...',
    release_date: '1999-10-15',
    poster_path: '/poster.jpg',
    backdrop_path: '/backdrop.jpg',
    vote_average: 8.4,
    vote_count: 25000,
    popularity: 100.5,
    genre_ids: [18, 53],
    original_language: 'en',
    adult: false,
  };

  it('should accept valid movie result', () => {
    const result = TMDBMovieResultSchema.safeParse(validResult);
    expect(result.success).toBe(true);
  });

  it('should apply defaults for optional fields', () => {
    const minimal = { id: 1, title: 'Test', original_title: 'Test' };
    const result = TMDBMovieResultSchema.safeParse(minimal);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.overview).toBe('');
      expect(result.data.release_date).toBe('');
      expect(result.data.poster_path).toBeNull();
      expect(result.data.vote_average).toBe(0);
      expect(result.data.genre_ids).toEqual([]);
      expect(result.data.adult).toBe(false);
    }
  });

  it('should reject missing id', () => {
    const { id: _, ...noId } = validResult;
    expect(TMDBMovieResultSchema.safeParse(noId).success).toBe(false);
  });
});

describe('TMDBPaginatedResponseSchema', () => {
  it('should accept valid paginated response', () => {
    const response = {
      page: 1,
      results: [
        {
          id: 550,
          title: 'Fight Club',
          original_title: 'Fight Club',
        },
      ],
      total_pages: 10,
      total_results: 200,
    };

    const result = TMDBPaginatedResponseSchema.safeParse(response);
    expect(result.success).toBe(true);
  });

  it('should accept empty results array', () => {
    const response = {
      page: 1,
      results: [],
      total_pages: 0,
      total_results: 0,
    };

    expect(TMDBPaginatedResponseSchema.safeParse(response).success).toBe(true);
  });
});

describe('TMDBMovieDetailSchema', () => {
  it('should accept valid detail with genres array', () => {
    const detail = {
      id: 550,
      title: 'Fight Club',
      original_title: 'Fight Club',
      overview: 'A movie',
      release_date: '1999-10-15',
      poster_path: '/poster.jpg',
      backdrop_path: null,
      vote_average: 8.4,
      vote_count: 25000,
      popularity: 100.5,
      genres: [{ id: 18, name: 'Drama' }],
      original_language: 'en',
      adult: false,
    };

    const result = TMDBMovieDetailSchema.safeParse(detail);
    expect(result.success).toBe(true);
  });

  it('should default genres to empty array', () => {
    const detail = {
      id: 1,
      title: 'Test',
      original_title: 'Test',
    };

    const result = TMDBMovieDetailSchema.safeParse(detail);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.genres).toEqual([]);
    }
  });
});
