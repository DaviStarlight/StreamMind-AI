import { describe, it, expect } from 'vitest';
import { PromptBuilder } from './prompt-builder';
import type { RecommendationInput, MovieReference } from '@streammind/shared-types';

describe('PromptBuilder', () => {
  const builder = new PromptBuilder();

  describe('buildSystemPrompt', () => {
    it('should return a non-empty system prompt', () => {
      const prompt = builder.buildSystemPrompt();
      expect(prompt.length).toBeGreaterThan(100);
    });

    it('should enforce JSON output in system prompt', () => {
      const prompt = builder.buildSystemPrompt();
      expect(prompt).toContain('JSON');
      expect(prompt).toContain('recommendations');
    });

    it('should warn about hallucination', () => {
      const prompt = builder.buildSystemPrompt();
      expect(prompt.toLowerCase()).toContain('hallucinate');
    });

    it('should specify the expected output schema', () => {
      const prompt = builder.buildSystemPrompt();
      expect(prompt).toContain('"movie"');
      expect(prompt).toContain('"confidence"');
      expect(prompt).toContain('"reason"');
      expect(prompt).toContain('"tags"');
    });
  });

  describe('buildUserPrompt', () => {
    const mockInput: RecommendationInput = {
      userQuery: 'Sci-fi movies like Interstellar',
      catalogMovieIds: [550, 27205, 157336],
      excludeMovieIds: [],
      maxResults: 5,
      language: 'en',
    };

    const mockCatalog: MovieReference[] = [
      { id: 550, title: 'Fight Club', mediaType: 'movie' },
      { id: 27205, title: 'Inception', mediaType: 'movie' },
      { id: 157336, title: 'Interstellar', mediaType: 'movie' },
    ];

    it('should include user query', () => {
      const prompt = builder.buildUserPrompt(mockInput, mockCatalog);
      expect(prompt).toContain('Sci-fi movies like Interstellar');
    });

    it('should include language preference', () => {
      const prompt = builder.buildUserPrompt(mockInput, mockCatalog);
      expect(prompt).toContain('en');
    });

    it('should include max results', () => {
      const prompt = builder.buildUserPrompt(mockInput, mockCatalog);
      expect(prompt).toContain('5');
    });

    it('should include catalog movies with IDs', () => {
      const prompt = builder.buildUserPrompt(mockInput, mockCatalog);
      expect(prompt).toContain('ID: 550');
      expect(prompt).toContain('Fight Club');
      expect(prompt).toContain('ID: 27205');
      expect(prompt).toContain('Inception');
    });

    it('should include exclude section when excludeMovieIds is non-empty', () => {
      const inputWithExcludes = { ...mockInput, excludeMovieIds: [550] };
      const prompt = builder.buildUserPrompt(inputWithExcludes, mockCatalog);
      expect(prompt).toContain('EXCLUDE');
      expect(prompt).toContain('550');
    });

    it('should not include exclude section when no excludes', () => {
      const prompt = builder.buildUserPrompt(mockInput, mockCatalog);
      expect(prompt).not.toContain('EXCLUDE');
    });
  });
});