import { describe, it, expect } from 'vitest';
import { MovieNormalizer } from './normalizer';
import type { TMDBMovieResult, TMDBMovieDetail } from './tmdb/tmdb-schemas';

describe('MovieNormalizer', () => {
  const normalizer = new MovieNormalizer();

  describe('fromTMDBResult', () => {
    const validResult: TMDBMovieResult = {
      id: 550,
      title: 'Fight Club',
      original_title: 'Fight Club',
      overview: 'An insomniac office worker and a soap maker form an underground fight club.',
      release_date: '1999-10-15',
      poster_path: '/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg',
      backdrop_path: '/hZkgoQYus5dXo3H8T7CYV25zIWt.jpg',
      vote_average: 8.433,
      vote_count: 25000,
      popularity: 100.5,
      genre_ids: [18, 53, 35],
      original_language: 'en',
      adult: false,
    };

    it('should normalize a TMDB result into a Movie', () => {
      const movie = normalizer.fromTMDBResult(validResult);

      expect(movie.id).toBe(550);
      expect(movie.title).toBe('Fight Club');
      expect(movie.overview).toContain('insomniac');
      expect(movie.releaseDate).toBe('1999-10-15');
      expect(movie.posterPath).toBe('/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg');
      expect(movie.adult).toBe(false);
    });

    it('should round voteAverage to one decimal', () => {
      const movie = normalizer.fromTMDBResult(validResult);
      expect(movie.voteAverage).toBe(8.4);
    });

    it('should map genre IDs to names', () => {
      const movie = normalizer.fromTMDBResult(validResult);
      expect(movie.genres).toEqual([
        { id: 18, name: 'Drama' },
        { id: 53, name: 'Thriller' },
        { id: 35, name: 'Comedy' },
      ]);
    });

    it('should label unknown genre IDs as "Unknown"', () => {
      const result = { ...validResult, genre_ids: [99999] };
      const movie = normalizer.fromTMDBResult(result);
      expect(movie.genres[0]!.name).toBe('Unknown');
    });

    it('should set localizedTitle when different from original', () => {
      const result = { ...validResult, title: 'Clube da Luta', original_title: 'Fight Club' };
      const movie = normalizer.fromTMDBResult(result);
      expect(movie.localizedTitle).toBe('Clube da Luta');
    });

    it('should not set localizedTitle when same as original', () => {
      const movie = normalizer.fromTMDBResult(validResult);
      expect(movie.localizedTitle).toBeUndefined();
    });

    it('should handle missing release_date with fallback', () => {
      const result = { ...validResult, release_date: '' };
      const movie = normalizer.fromTMDBResult(result);
      expect(movie.releaseDate).toBe('0000-01-01');
    });

    it('should handle invalid release_date format', () => {
      const result = { ...validResult, release_date: 'invalid' };
      const movie = normalizer.fromTMDBResult(result);
      expect(movie.releaseDate).toBe('0000-01-01');
    });
  });

  describe('fromTMDBDetail', () => {
    const validDetail: TMDBMovieDetail = {
      id: 550,
      title: 'Fight Club',
      original_title: 'Fight Club',
      overview: 'An insomniac office worker...',
      release_date: '1999-10-15',
      poster_path: '/poster.jpg',
      backdrop_path: '/backdrop.jpg',
      vote_average: 8.4,
      vote_count: 25000,
      popularity: 100.5,
      genres: [
        { id: 18, name: 'Drama' },
        { id: 53, name: 'Thriller' },
      ],
      original_language: 'en',
      adult: false,
    };

    it('should normalize a TMDB detail into a Movie', () => {
      const movie = normalizer.fromTMDBDetail(validDetail);

      expect(movie.id).toBe(550);
      expect(movie.title).toBe('Fight Club');
      expect(movie.genres).toHaveLength(2);
      expect(movie.genres[0]!.name).toBe('Drama');
    });

    it('should use genre names from the detail response directly', () => {
      const detail = {
        ...validDetail,
        genres: [{ id: 99999, name: 'Custom Genre' }],
      };
      const movie = normalizer.fromTMDBDetail(detail);
      expect(movie.genres[0]!.name).toBe('Custom Genre');
    });
  });
});