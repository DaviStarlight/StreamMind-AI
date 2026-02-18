import { describe, it, expect } from 'vitest';
import { buildImageUrl, TMDB_IMAGE_BASE_URL, POSTER_SIZES, BACKDROP_SIZES } from './tmdb-constants';

describe('tmdb-constants', () => {
  describe('TMDB_IMAGE_BASE_URL', () => {
    it('should be the correct TMDB image base URL', () => {
      expect(TMDB_IMAGE_BASE_URL).toBe('https://image.tmdb.org/t/p');
    });
  });

  describe('POSTER_SIZES', () => {
    it('should contain expected sizes', () => {
      expect(POSTER_SIZES).toContain('w500');
      expect(POSTER_SIZES).toContain('original');
    });
  });

  describe('BACKDROP_SIZES', () => {
    it('should contain expected sizes', () => {
      expect(BACKDROP_SIZES).toContain('w1280');
      expect(BACKDROP_SIZES).toContain('original');
    });
  });

  describe('buildImageUrl', () => {
    it('should build a full URL with default size (w500)', () => {
      const url = buildImageUrl('/abc123.jpg');
      expect(url).toBe('https://image.tmdb.org/t/p/w500/abc123.jpg');
    });

    it('should build a full URL with custom size', () => {
      const url = buildImageUrl('/abc123.jpg', 'w185');
      expect(url).toBe('https://image.tmdb.org/t/p/w185/abc123.jpg');
    });

    it('should build a full URL with original size', () => {
      const url = buildImageUrl('/abc123.jpg', 'original');
      expect(url).toBe('https://image.tmdb.org/t/p/original/abc123.jpg');
    });

    it('should return null for null path', () => {
      const url = buildImageUrl(null);
      expect(url).toBeNull();
    });

    it('should return null for null path even with size', () => {
      const url = buildImageUrl(null, 'w500');
      expect(url).toBeNull();
    });
  });
});
