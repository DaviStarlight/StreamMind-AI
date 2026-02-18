import type { FastifyInstance } from 'fastify';
import { RecommendRequestSchema } from '@streammind/shared-types';
import type { AppConfig } from '@streammind/shared-types';
import { LLMOrchestrator, OpenAIAdapter } from '@streammind/llm-adapter';
import { TMDBService } from '@streammind/catalog-core';
import { RecommendationService } from '@streammind/recommendation-core';
import { LLMOrchestratorError } from '@streammind/llm-adapter';

/**
 * Recommendation endpoint.
 *
 * POST /api/recommend
 *
 * Accepts a user query and BYOK credentials, returns
 * AI-generated movie recommendations constrained to real catalog.
 *
 * Security:
 * - API key is used for ONE request, then discarded.
 * - Input is validated with Zod schemas.
 * - LLM output is cross-checked against the catalog.
 */
export function recommendRoute(app: FastifyInstance, config: AppConfig): void {
  app.post('/recommend', async (request, reply) => {
    const startTime = Date.now();
    const requestId = crypto.randomUUID();

    try {
      // Step 1: Validate request body
      const parseResult = RecommendRequestSchema.safeParse(request.body);
      if (!parseResult.success) {
        return reply.status(400).send({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Invalid request body',
            details: parseResult.error.flatten(),
          },
          meta: {
            requestId,
            timestamp: new Date().toISOString(),
          },
        });
      }

      const body = parseResult.data;

      // Step 2: Create provider adapter (BYOK)
      // Currently only OpenAI — extensible via provider factory
      const llmProvider = createProviderAdapter(body.provider);

      // Step 3: Initialize services
      const orchestrator = new LLMOrchestrator(llmProvider);
      const catalogProvider = new TMDBService(config.tmdb);
      const recommendationService = new RecommendationService(catalogProvider, orchestrator);

      // Step 4: Generate recommendations
      const { output, movies } = await recommendationService.recommend(body.query, {
        provider: body.provider,
        apiKey: body.apiKey,
        model: body.model,
        maxTokens: 4096,
        temperature: 0.3,
        timeoutMs: 30000,
      }, {
        maxResults: body.maxResults,
        language: body.language,
        excludeMovieIds: body.excludeMovieIds,
      });

      // Step 5: Return success response
      const processingTimeMs = Date.now() - startTime;

      return reply.status(200).send({
        success: true,
        data: {
          ...output,
          enrichedMovies: movies,
        },
        meta: {
          requestId,
          timestamp: new Date().toISOString(),
          processingTimeMs,
        },
      });
    } catch (error) {
      // Handle known LLM errors gracefully
      if (error instanceof LLMOrchestratorError) {
        const statusCode = getStatusCodeForLLMError(error.code);
        return reply.status(statusCode).send({
          success: false,
          error: {
            code: error.code,
            message: error.message,
          },
          meta: {
            requestId,
            timestamp: new Date().toISOString(),
          },
        });
      }

      // Unknown errors
      request.log.error(error, 'Unexpected error in /recommend');
      return reply.status(500).send({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message: 'An unexpected error occurred',
        },
        meta: {
          requestId,
          timestamp: new Date().toISOString(),
        },
      });
    }
  });
}

// ─── Helpers ─────────────────────────────────

/**
 * Factory for creating LLM provider adapters.
 * Extensible — add new providers here as they're implemented.
 */
function createProviderAdapter(provider: string) {
  switch (provider) {
    case 'openai':
      return new OpenAIAdapter();
    // case 'anthropic':
    //   return new AnthropicAdapter(); // TODO: Roadmap v0.2
    // case 'google':
    //   return new GoogleAdapter(); // TODO: Roadmap v0.2
    default:
      throw new Error(`Unsupported LLM provider: ${provider}`);
  }
}

/**
 * Map LLM error codes to HTTP status codes.
 */
function getStatusCodeForLLMError(code: string): number {
  const mapping: Record<string, number> = {
    INVALID_API_KEY: 401,
    RATE_LIMITED: 429,
    TIMEOUT: 504,
    INVALID_RESPONSE: 502,
    VALIDATION_FAILED: 422,
    HALLUCINATION_DETECTED: 422,
    MAX_RETRIES_EXCEEDED: 502,
    PROVIDER_ERROR: 502,
    UNKNOWN: 500,
  };

  return mapping[code] ?? 500;
}
