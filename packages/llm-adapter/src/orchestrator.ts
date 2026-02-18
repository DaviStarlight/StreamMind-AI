import type {
  LLMProviderConfig,
  RecommendationInput,
  RecommendationOutput,
  MovieReference,
  LLMErrorCode,
} from '@streammind/shared-types';
import type { LLMProvider } from './provider-interface';
import { PromptBuilder } from './prompt-builder';
import { ResponseValidator } from './response-validator';

// ─── Custom Error ────────────────────────────

export class LLMOrchestratorError extends Error {
  constructor(
    message: string,
    public readonly code: LLMErrorCode,
    public readonly retryable: boolean = false,
  ) {
    super(message);
    this.name = 'LLMOrchestratorError';
  }
}

// ─── Configuration ───────────────────────────

interface OrchestratorConfig {
  /** Maximum retry attempts for invalid LLM responses. */
  maxRetries: number;
  /** Minimum valid items required to accept a response. */
  minValidItems: number;
}

const DEFAULT_CONFIG: OrchestratorConfig = {
  maxRetries: 3,
  minValidItems: 1,
};

// ─── Orchestrator ────────────────────────────

/**
 * LLM Orchestrator — the central coordination layer.
 *
 * Responsibilities:
 * 1. Accept a recommendation request.
 * 2. Build structured prompts.
 * 3. Delegate to the appropriate LLM provider.
 * 4. Validate and sanitize the response.
 * 5. Detect and handle hallucinations.
 * 6. Retry on invalid output (up to maxRetries).
 * 7. Return validated, catalog-constrained recommendations.
 *
 * This class depends on abstractions (LLMProvider interface),
 * NOT concrete implementations — enabling easy provider swaps.
 */
export class LLMOrchestrator {
  private readonly promptBuilder: PromptBuilder;
  private readonly responseValidator: ResponseValidator;
  private readonly config: OrchestratorConfig;

  constructor(
    private readonly provider: LLMProvider,
    config: Partial<OrchestratorConfig> = {},
  ) {
    this.promptBuilder = new PromptBuilder();
    this.responseValidator = new ResponseValidator();
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Generate validated movie recommendations.
   *
   * @param input - User's recommendation request.
   * @param catalogMovies - Movies available in the catalog.
   * @param providerConfig - BYOK provider configuration.
   * @returns Validated recommendation output.
   * @throws LLMOrchestratorError on unrecoverable failures.
   */
  async generateRecommendations(
    input: RecommendationInput,
    catalogMovies: MovieReference[],
    providerConfig: LLMProviderConfig,
  ): Promise<RecommendationOutput> {
    const startTime = Date.now();
    const validMovieIds = new Set(input.catalogMovieIds);

    const systemPrompt = this.promptBuilder.buildSystemPrompt();
    const userPrompt = this.promptBuilder.buildUserPrompt(input, catalogMovies);

    let lastError: Error | null = null;
    let totalTokens = 0;

    for (let attempt = 0; attempt <= this.config.maxRetries; attempt++) {
      try {
        // Call the LLM provider
        const rawResponse = await this.provider.complete(systemPrompt, userPrompt, providerConfig);

        if (rawResponse.usage) {
          totalTokens += rawResponse.usage.totalTokens;
        }

        // Validate and cross-check the response
        const validationResult = this.responseValidator.validate(rawResponse.content, validMovieIds);

        if (!validationResult) {
          console.warn(
            `[LLMOrchestrator] Attempt ${attempt + 1}: invalid JSON structure. finishReason=${rawResponse.finishReason}, contentLength=${rawResponse.content.length}`,
          );
          throw new LLMOrchestratorError(
            `LLM returned invalid JSON structure (attempt ${attempt + 1})`,
            'VALIDATION_FAILED',
            true,
          );
        }

        // Check for hallucinations
        if (validationResult.hallucinations.length > 0) {
          console.warn(
            `[LLMOrchestrator] Hallucinations detected: ${validationResult.hallucinations.join(', ')}`,
          );

          if (validationResult.items.length < this.config.minValidItems) {
            throw new LLMOrchestratorError(
              `Too many hallucinated movies (${validationResult.hallucinations.length}). ` +
                `Only ${validationResult.items.length} valid items remain.`,
              'HALLUCINATION_DETECTED',
              true,
            );
          }
        }

        // We have enough valid items — return successfully
        if (validationResult.items.length >= this.config.minValidItems) {
          const processingTimeMs = Date.now() - startTime;

          return {
            recommendations: validationResult.items.slice(0, input.maxResults),
            provider: this.provider.name,
            model: rawResponse.model,
            processingTimeMs,
            tokensUsed: totalTokens > 0 ? totalTokens : undefined,
          };
        }

        throw new LLMOrchestratorError(
          `Insufficient valid recommendations: got ${validationResult.items.length}, need ${this.config.minValidItems}`,
          'VALIDATION_FAILED',
          true,
        );
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));

        if (error instanceof LLMOrchestratorError && !error.retryable) {
          throw error;
        }

        if (attempt === this.config.maxRetries) {
          break;
        }

        console.warn(
          `[LLMOrchestrator] Attempt ${attempt + 1} failed, retrying... Error: ${lastError.message}`,
        );
      }
    }

    throw new LLMOrchestratorError(
      `Max retries exceeded. Last error: ${lastError?.message ?? 'Unknown'}`,
      'MAX_RETRIES_EXCEEDED',
      false,
    );
  }
}
