import { describe, it, expect } from 'vitest';
import { ResponseValidator } from './response-validator';

describe('ResponseValidator', () => {
  const validator = new ResponseValidator();

  const validMovieIds = new Set([550, 27205, 157336, 680]);

  describe('validate', () => {
    it('should validate a correct JSON response', () => {
      const rawContent = JSON.stringify({
        recommendations: [
          {
            movie: { id: 550, title: 'Fight Club' },
            confidence: 0.95,
            reason: 'A gripping psychological thriller with deep themes about identity.',
            tags: ['thriller', 'cult-classic'],
          },
          {
            movie: { id: 27205, title: 'Inception' },
            confidence: 0.88,
            reason: 'Mind-bending sci-fi with stunning visuals and complex storytelling.',
            tags: ['sci-fi', 'mind-bending'],
          },
        ],
      });

      const result = validator.validate(rawContent, validMovieIds);
      expect(result).not.toBeNull();
      expect(result!.items).toHaveLength(2);
      expect(result!.hallucinations).toHaveLength(0);
    });

    it('should detect hallucinated movies (IDs not in catalog)', () => {
      const rawContent = JSON.stringify({
        recommendations: [
          {
            movie: { id: 550, title: 'Fight Club' },
            confidence: 0.9,
            reason: 'A great movie that matches your taste perfectly.',
            tags: [],
          },
          {
            movie: { id: 99999, title: 'Fake Movie' },
            confidence: 0.8,
            reason: 'This movie does not exist in the catalog at all.',
            tags: [],
          },
        ],
      });

      const result = validator.validate(rawContent, validMovieIds);
      expect(result).not.toBeNull();
      expect(result!.items).toHaveLength(1);
      expect(result!.items[0]!.movie.id).toBe(550);
      expect(result!.hallucinations).toEqual([99999]);
    });

    it('should return null for invalid JSON', () => {
      const result = validator.validate('not valid json {{{', validMovieIds);
      expect(result).toBeNull();
    });

    it('should return null for JSON that does not match schema', () => {
      const result = validator.validate(JSON.stringify({ foo: 'bar' }), validMovieIds);
      expect(result).toBeNull();
    });

    it('should handle markdown-wrapped JSON (```json)', () => {
      const rawContent = '```json\n' + JSON.stringify({
        recommendations: [
          {
            movie: { id: 680, title: 'Pulp Fiction' },
            confidence: 0.92,
            reason: 'A non-linear masterpiece with sharp dialogue and memorable scenes.',
            tags: ['crime', 'classic'],
          },
        ],
      }) + '\n```';

      const result = validator.validate(rawContent, validMovieIds);
      expect(result).not.toBeNull();
      expect(result!.items).toHaveLength(1);
      expect(result!.items[0]!.movie.title).toBe('Pulp Fiction');
    });

    it('should handle markdown-wrapped JSON (``` without json tag)', () => {
      const rawContent = '```\n' + JSON.stringify({
        recommendations: [
          {
            movie: { id: 550, title: 'Fight Club' },
            confidence: 0.85,
            reason: 'Excellent match for fans of psychological drama genre.',
            tags: [],
          },
        ],
      }) + '\n```';

      const result = validator.validate(rawContent, validMovieIds);
      expect(result).not.toBeNull();
      expect(result!.items).toHaveLength(1);
    });

    it('should return all hallucinations when none match catalog', () => {
      const rawContent = JSON.stringify({
        recommendations: [
          {
            movie: { id: 11111, title: 'Not Real' },
            confidence: 0.9,
            reason: 'This movie is completely made up by the model.',
            tags: [],
          },
          {
            movie: { id: 22222, title: 'Also Fake' },
            confidence: 0.8,
            reason: 'Another hallucinated movie that does not exist.',
            tags: [],
          },
        ],
      });

      const result = validator.validate(rawContent, validMovieIds);
      expect(result).not.toBeNull();
      expect(result!.items).toHaveLength(0);
      expect(result!.hallucinations).toEqual([11111, 22222]);
    });

    it('should return null for empty recommendations array', () => {
      const rawContent = JSON.stringify({ recommendations: [] });
      const result = validator.validate(rawContent, validMovieIds);
      expect(result).toBeNull();
    });
  });
});
