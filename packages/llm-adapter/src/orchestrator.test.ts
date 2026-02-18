import { describe, it, expect, vi } from 'vitest';
import { LLMOrchestrator, LLMOrchestratorError } from './orchestrator';
import type { LLMProvider } from './provider-interface';
import type {
  RecommendationInput,
  MovieReference,
  LLMProviderConfig,
  RawLLMResponse,
} from '@streammind/shared-types';

// ─── Helpers ────────────────────────────────

function createMockProvider(response: RawLLMResponse): LLMProvider {
  return {
    name: 'mock-provider',
    complete: vi.fn().mockResolvedValue(response),
  };
}

function createFailingProvider(error: Error): LLMProvider {
  return {
    name: 'mock-provider',
    complete: vi.fn().mockRejectedValue(error),
  };
}

const mockConfig: LLMProviderConfig = {
  provider: 'openai',
  apiKey: 'sk-test-key',
  model: 'gpt-4o-mini',
  maxTokens: 2048,
  temperature: 0.3,
  timeoutMs: 30000,
};

const mockInput: RecommendationInput = {
  userQuery: 'Action movies',
  catalogMovieIds: [550, 27205, 157336],
  excludeMovieIds: [],
  maxResults: 3,
  language: 'en',
};

const mockCatalog: MovieReference[] = [
  { id: 550, title: 'Fight Club', mediaType: 'movie' },
  { id: 27205, title: 'Inception', mediaType: 'movie' },
  { id: 157336, title: 'Interstellar', mediaType: 'movie' },
];

function validLLMResponse(): RawLLMResponse {
  return {
    content: JSON.stringify({
      recommendations: [
        {
          movie: { id: 550, title: 'Fight Club' },
          confidence: 0.95,
          reason: 'An intense action-packed film with gritty fight sequences.',
          tags: ['action', 'thriller'],
        },
        {
          movie: { id: 27205, title: 'Inception' },
          confidence: 0.9,
          reason: 'High-octane action combined with mind-bending storytelling.',
          tags: ['sci-fi', 'action'],
        },
      ],
    }),
    model: 'gpt-4o-mini',
    usage: { promptTokens: 500, completionTokens: 200, totalTokens: 700 },
    finishReason: 'stop',
  };
}

// ─── Tests ──────────────────────────────────

describe('LLMOrchestrator', () => {
  it('should return valid recommendations on successful LLM response', async () => {
    const provider = createMockProvider(validLLMResponse());
    const orchestrator = new LLMOrchestrator(provider, { maxRetries: 0 });

    const result = await orchestrator.generateRecommendations(mockInput, mockCatalog, mockConfig);

    expect(result.recommendations).toHaveLength(2);
    expect(result.provider).toBe('mock-provider');
    expect(result.model).toBe('gpt-4o-mini');
    expect(result.processingTimeMs).toBeGreaterThanOrEqual(0);
    expect(result.tokensUsed).toBe(700);
  });

  it('should filter hallucinated movies and still return valid items', async () => {
    const responseWithHallucination: RawLLMResponse = {
      content: JSON.stringify({
        recommendations: [
          {
            movie: { id: 550, title: 'Fight Club' },
            confidence: 0.9,
            reason: 'A great movie that perfectly matches your taste profile.',
            tags: [],
          },
          {
            movie: { id: 99999, title: 'Fake Movie' },
            confidence: 0.8,
            reason: 'This movie was hallucinated and should be filtered out.',
            tags: [],
          },
        ],
      }),
      model: 'gpt-4o-mini',
    };

    const provider = createMockProvider(responseWithHallucination);
    const orchestrator = new LLMOrchestrator(provider, { maxRetries: 0, minValidItems: 1 });

    const result = await orchestrator.generateRecommendations(mockInput, mockCatalog, mockConfig);

    expect(result.recommendations).toHaveLength(1);
    expect(result.recommendations[0]!.movie.id).toBe(550);
  });

  it('should throw HALLUCINATION_DETECTED if too few valid items remain', async () => {
    const allHallucinated: RawLLMResponse = {
      content: JSON.stringify({
        recommendations: [
          {
            movie: { id: 99999, title: 'Fake' },
            confidence: 0.9,
            reason: 'This is a hallucinated movie not in catalog.',
            tags: [],
          },
        ],
      }),
      model: 'gpt-4o-mini',
    };

    const provider = createMockProvider(allHallucinated);
    const orchestrator = new LLMOrchestrator(provider, { maxRetries: 0, minValidItems: 1 });

    await expect(
      orchestrator.generateRecommendations(mockInput, mockCatalog, mockConfig),
    ).rejects.toThrow(LLMOrchestratorError);
  });

  it('should throw VALIDATION_FAILED on invalid JSON from LLM', async () => {
    const badResponse: RawLLMResponse = {
      content: 'This is not JSON at all!',
      model: 'gpt-4o-mini',
    };

    const provider = createMockProvider(badResponse);
    const orchestrator = new LLMOrchestrator(provider, { maxRetries: 0 });

    await expect(
      orchestrator.generateRecommendations(mockInput, mockCatalog, mockConfig),
    ).rejects.toThrow(LLMOrchestratorError);
  });

  it('should retry on retryable errors', async () => {
    const badResponse: RawLLMResponse = {
      content: 'invalid json',
      model: 'gpt-4o-mini',
    };

    const provider = createMockProvider(badResponse);
    const orchestrator = new LLMOrchestrator(provider, { maxRetries: 2 });

    await expect(
      orchestrator.generateRecommendations(mockInput, mockCatalog, mockConfig),
    ).rejects.toThrow('Max retries exceeded');

    // Should have been called 3 times (initial + 2 retries)
    expect(provider.complete).toHaveBeenCalledTimes(3);
  });

  it('should propagate non-retryable provider errors', async () => {
    const error = new LLMOrchestratorError('Invalid key', 'INVALID_API_KEY', false);
    const provider = createFailingProvider(error);
    const orchestrator = new LLMOrchestrator(provider, { maxRetries: 2 });

    await expect(
      orchestrator.generateRecommendations(mockInput, mockCatalog, mockConfig),
    ).rejects.toThrow('Invalid key');

    // Should not retry non-retryable errors
    expect(provider.complete).toHaveBeenCalledTimes(1);
  });

  it('should respect maxResults and slice recommendations', async () => {
    const manyRecommendations: RawLLMResponse = {
      content: JSON.stringify({
        recommendations: [
          { movie: { id: 550, title: 'Fight Club' }, confidence: 0.95, reason: 'Great action movie with deep psychological themes.', tags: [] },
          { movie: { id: 27205, title: 'Inception' }, confidence: 0.9, reason: 'Mind-bending action thriller with stunning scenes.', tags: [] },
          { movie: { id: 157336, title: 'Interstellar' }, confidence: 0.85, reason: 'Epic space adventure with emotional storytelling.', tags: [] },
        ],
      }),
      model: 'gpt-4o-mini',
    };

    const inputWith1Max = { ...mockInput, maxResults: 1 };
    const provider = createMockProvider(manyRecommendations);
    const orchestrator = new LLMOrchestrator(provider, { maxRetries: 0 });

    const result = await orchestrator.generateRecommendations(inputWith1Max, mockCatalog, mockConfig);
    expect(result.recommendations).toHaveLength(1);
  });
});

describe('LLMOrchestratorError', () => {
  it('should have correct properties', () => {
    const error = new LLMOrchestratorError('Test error', 'TIMEOUT', true);
    expect(error.message).toBe('Test error');
    expect(error.code).toBe('TIMEOUT');
    expect(error.retryable).toBe(true);
    expect(error.name).toBe('LLMOrchestratorError');
  });

  it('should default retryable to false', () => {
    const error = new LLMOrchestratorError('Test', 'UNKNOWN');
    expect(error.retryable).toBe(false);
  });
});
