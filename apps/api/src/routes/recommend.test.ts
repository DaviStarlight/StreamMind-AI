import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Fastify, { type FastifyInstance } from 'fastify';

describe('Recommend Route — Validation', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = Fastify({ logger: false });

    // Register a minimal recommend route clone for validation testing only
    // (without actual LLM/TMDB calls which require real keys)
    app.post('/api/recommend', async (request, reply) => {
      const { RecommendRequestSchema } = await import('@streammind/shared-types');
      const parseResult = RecommendRequestSchema.safeParse(request.body);

      if (!parseResult.success) {
        return reply.status(400).send({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid request body',
            details: parseResult.error.flatten(),
          },
        });
      }

      // Return a mock success to validate the request was accepted
      return reply.status(200).send({
        success: true,
        data: {
          query: parseResult.data.query,
          provider: parseResult.data.provider,
          model: parseResult.data.model,
        },
      });
    });

    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('should reject empty request body', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/recommend',
      payload: {},
    });

    expect(response.statusCode).toBe(400);
    const body = response.json();
    expect(body.success).toBe(false);
    expect(body.error.code).toBe('VALIDATION_ERROR');
  });

  it('should reject missing query', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/recommend',
      payload: {
        provider: 'openai',
        apiKey: 'sk-test',
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it('should reject missing apiKey', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/recommend',
      payload: {
        query: 'Action movies',
        provider: 'openai',
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it('should reject invalid provider', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/recommend',
      payload: {
        query: 'Action movies',
        provider: 'invalid-provider',
        apiKey: 'sk-test',
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it('should accept valid request with defaults', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/recommend',
      payload: {
        query: 'Action movies like John Wick',
        provider: 'openai',
        apiKey: 'sk-test-key-12345',
      },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.success).toBe(true);
    expect(body.data.query).toBe('Action movies like John Wick');
    expect(body.data.provider).toBe('openai');
    expect(body.data.model).toBe('gpt-4o-mini');
  });

  it('should accept valid request with custom model', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/recommend',
      payload: {
        query: 'Horror movies',
        provider: 'openai',
        apiKey: 'sk-test-key-12345',
        model: 'gpt-4o',
        maxResults: 10,
        language: 'pt',
      },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.data.model).toBe('gpt-4o');
  });

  it('should reject query exceeding max length', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/recommend',
      payload: {
        query: 'a'.repeat(2001),
        provider: 'openai',
        apiKey: 'sk-test-key',
      },
    });

    expect(response.statusCode).toBe(400);
  });
});
