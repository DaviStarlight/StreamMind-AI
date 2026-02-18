import { describe, it, expect } from 'vitest';
import {
  MovieSchema,
  GenreSchema,
  MovieReferenceSchema,
  RecommendationItemSchema,
  RecommendationInputSchema,
  RecommendationOutputSchema,
  LLMProviderConfigSchema,
  RawLLMResponseSchema,
  LLMErrorCodeEnum,
  RecommendRequestSchema,
  ApiErrorResponseSchema,
  HealthCheckResponseSchema,
  ServerConfigSchema,
  TMDBConfigSchema,
  SecurityConfigSchema,
  AppConfigSchema,
} from './index';

// ─── Movie Schemas ──────────────────────────

describe('GenreSchema', () => {
  it('should accept valid genre', () => {
    const result = GenreSchema.safeParse({ id: 28, name: 'Action' });
    expect(result.success).toBe(true);
  });

  it('should reject non-positive id', () => {
    expect(GenreSchema.safeParse({ id: 0, name: 'X' }).success).toBe(false);
    expect(GenreSchema.safeParse({ id: -1, name: 'X' }).success).toBe(false);
  });

  it('should reject empty name', () => {
    expect(GenreSchema.safeParse({ id: 1, name: '' }).success).toBe(false);
  });
});

describe('MovieSchema', () => {
  const validMovie = {
    id: 550,
    title: 'Fight Club',
    overview: 'An insomniac office worker...',
    releaseDate: '1999-10-15',
    posterPath: '/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg',
    backdropPath: '/hZkgoQYus5dXo3H8T7CYV25zIWt.jpg',
    voteAverage: 8.4,
    voteCount: 25000,
    popularity: 100.5,
    genres: [{ id: 18, name: 'Drama' }],
    originalLanguage: 'en',
    adult: false,
  };

  it('should accept a valid movie', () => {
    const result = MovieSchema.safeParse(validMovie);
    expect(result.success).toBe(true);
  });

  it('should accept null poster and backdrop paths', () => {
    const result = MovieSchema.safeParse({ ...validMovie, posterPath: null, backdropPath: null });
    expect(result.success).toBe(true);
  });

  it('should reject invalid date format', () => {
    const result = MovieSchema.safeParse({ ...validMovie, releaseDate: '10-15-1999' });
    expect(result.success).toBe(false);
  });

  it('should reject voteAverage > 10', () => {
    expect(MovieSchema.safeParse({ ...validMovie, voteAverage: 11 }).success).toBe(false);
  });

  it('should reject voteAverage < 0', () => {
    expect(MovieSchema.safeParse({ ...validMovie, voteAverage: -1 }).success).toBe(false);
  });

  it('should reject missing title', () => {
    const { title: _, ...noTitle } = validMovie;
    expect(MovieSchema.safeParse(noTitle).success).toBe(false);
  });
});

describe('MovieReferenceSchema', () => {
  it('should accept valid reference', () => {
    expect(MovieReferenceSchema.safeParse({ id: 1, title: 'Test' }).success).toBe(true);
  });

  it('should reject empty title', () => {
    expect(MovieReferenceSchema.safeParse({ id: 1, title: '' }).success).toBe(false);
  });
});

// ─── Recommendation Schemas ─────────────────

describe('RecommendationItemSchema', () => {
  it('should accept valid item', () => {
    const result = RecommendationItemSchema.safeParse({
      movie: { id: 550, title: 'Fight Club' },
      confidence: 0.95,
      reason: 'A gripping psychological thriller with deep themes.',
      tags: ['thriller', 'cult-classic'],
    });
    expect(result.success).toBe(true);
  });

  it('should reject confidence > 1', () => {
    const result = RecommendationItemSchema.safeParse({
      movie: { id: 1, title: 'X' },
      confidence: 1.5,
      reason: 'Some reason that is long enough.',
      tags: [],
    });
    expect(result.success).toBe(false);
  });

  it('should reject short reason', () => {
    const result = RecommendationItemSchema.safeParse({
      movie: { id: 1, title: 'X' },
      confidence: 0.5,
      reason: 'Short',
      tags: [],
    });
    expect(result.success).toBe(false);
  });

  it('should default tags to empty array', () => {
    const result = RecommendationItemSchema.safeParse({
      movie: { id: 1, title: 'X' },
      confidence: 0.5,
      reason: 'A sufficiently long reason for the recommendation.',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.tags).toEqual([]);
    }
  });
});

describe('RecommendationInputSchema', () => {
  it('should accept valid input with defaults', () => {
    const result = RecommendationInputSchema.safeParse({
      userQuery: 'Sci-fi movies like Interstellar',
      catalogMovieIds: [1, 2, 3],
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.maxResults).toBe(5);
      expect(result.data.language).toBe('en');
      expect(result.data.excludeMovieIds).toEqual([]);
    }
  });

  it('should reject empty query', () => {
    expect(
      RecommendationInputSchema.safeParse({ userQuery: '', catalogMovieIds: [1] }).success,
    ).toBe(false);
  });

  it('should reject empty catalog', () => {
    expect(
      RecommendationInputSchema.safeParse({ userQuery: 'test', catalogMovieIds: [] }).success,
    ).toBe(false);
  });
});

describe('RecommendationOutputSchema', () => {
  it('should accept valid output', () => {
    const result = RecommendationOutputSchema.safeParse({
      recommendations: [
        {
          movie: { id: 1, title: 'Movie' },
          confidence: 0.9,
          reason: 'A great movie for lovers of the genre.',
          tags: ['action'],
        },
      ],
      provider: 'openai',
      model: 'gpt-4o',
      processingTimeMs: 1500,
      tokensUsed: 500,
    });
    expect(result.success).toBe(true);
  });
});

// ─── LLM Schemas ────────────────────────────

describe('LLMProviderConfigSchema', () => {
  it('should accept valid config with defaults', () => {
    const result = LLMProviderConfigSchema.safeParse({
      provider: 'openai',
      apiKey: 'sk-test-key-123',
      model: 'gpt-4o-mini',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.maxTokens).toBe(2048);
      expect(result.data.temperature).toBe(0.3);
      expect(result.data.timeoutMs).toBe(30000);
    }
  });

  it('should reject invalid provider', () => {
    expect(
      LLMProviderConfigSchema.safeParse({
        provider: 'invalid',
        apiKey: 'key',
        model: 'model',
      }).success,
    ).toBe(false);
  });

  it('should reject empty apiKey', () => {
    expect(
      LLMProviderConfigSchema.safeParse({
        provider: 'openai',
        apiKey: '',
        model: 'gpt-4o',
      }).success,
    ).toBe(false);
  });
});

describe('RawLLMResponseSchema', () => {
  it('should accept valid response', () => {
    const result = RawLLMResponseSchema.safeParse({
      content: '{"recommendations":[]}',
      model: 'gpt-4o',
      usage: { promptTokens: 100, completionTokens: 200, totalTokens: 300 },
      finishReason: 'stop',
    });
    expect(result.success).toBe(true);
  });

  it('should accept without optional usage', () => {
    const result = RawLLMResponseSchema.safeParse({
      content: 'response',
      model: 'gpt-4o',
    });
    expect(result.success).toBe(true);
  });
});

describe('LLMErrorCodeEnum', () => {
  it('should accept all valid error codes', () => {
    const codes = [
      'INVALID_API_KEY',
      'RATE_LIMITED',
      'TIMEOUT',
      'INVALID_RESPONSE',
      'VALIDATION_FAILED',
      'PROVIDER_ERROR',
      'HALLUCINATION_DETECTED',
      'MAX_RETRIES_EXCEEDED',
      'UNKNOWN',
    ];
    for (const code of codes) {
      expect(LLMErrorCodeEnum.safeParse(code).success).toBe(true);
    }
  });

  it('should reject invalid code', () => {
    expect(LLMErrorCodeEnum.safeParse('NOT_A_CODE').success).toBe(false);
  });
});

// ─── API Schemas ────────────────────────────

describe('RecommendRequestSchema', () => {
  it('should accept valid request with defaults', () => {
    const result = RecommendRequestSchema.safeParse({
      query: 'Comedy movies',
      provider: 'openai',
      apiKey: 'sk-key-123',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.model).toBe('gpt-4o-mini');
      expect(result.data.maxResults).toBe(5);
      expect(result.data.language).toBe('en');
    }
  });

  it('should reject empty query', () => {
    expect(
      RecommendRequestSchema.safeParse({
        query: '',
        provider: 'openai',
        apiKey: 'key',
      }).success,
    ).toBe(false);
  });
});

describe('ApiErrorResponseSchema', () => {
  it('should accept valid error response', () => {
    const result = ApiErrorResponseSchema.safeParse({
      success: false,
      error: { code: 'ERROR', message: 'Something failed' },
    });
    expect(result.success).toBe(true);
  });
});

describe('HealthCheckResponseSchema', () => {
  it('should accept valid health response', () => {
    const result = HealthCheckResponseSchema.safeParse({
      status: 'healthy',
      version: '0.1.0',
      uptime: 3600,
      services: { api: 'up', tmdb: 'unknown' },
    });
    expect(result.success).toBe(true);
  });
});

// ─── Config Schemas ─────────────────────────

describe('ServerConfigSchema', () => {
  it('should apply defaults', () => {
    const result = ServerConfigSchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.port).toBe(3001);
      expect(result.data.host).toBe('0.0.0.0');
      expect(result.data.nodeEnv).toBe('development');
    }
  });

  it('should coerce string port to number', () => {
    const result = ServerConfigSchema.safeParse({ port: '8080' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.port).toBe(8080);
    }
  });
});

describe('TMDBConfigSchema', () => {
  it('should reject missing apiKey', () => {
    expect(TMDBConfigSchema.safeParse({}).success).toBe(false);
  });

  it('should apply default baseUrl', () => {
    const result = TMDBConfigSchema.safeParse({ apiKey: 'test-key' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.baseUrl).toBe('https://api.themoviedb.org/3');
    }
  });
});

describe('SecurityConfigSchema', () => {
  it('should apply defaults', () => {
    const result = SecurityConfigSchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.corsOrigin).toBe('chrome-extension://*');
      expect(result.data.rateLimitMax).toBe(100);
    }
  });
});

describe('AppConfigSchema', () => {
  it('should accept valid full config', () => {
    const result = AppConfigSchema.safeParse({
      server: { port: 3001 },
      tmdb: { apiKey: 'test-key' },
      security: {},
    });
    expect(result.success).toBe(true);
  });
});