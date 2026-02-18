/**
 * API client for communicating with the StreamMind backend.
 *
 * Security:
 * - API key is passed per-request, never cached in the client layer.
 * - The backend NEVER stores the key.
 */

const API_BASE_URL = 'http://localhost:3001/api';

interface RecommendParams {
  query: string;
  apiKey: string;
  provider: string;
  model: string;
  maxResults?: number;
  language?: string;
}

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta?: {
    requestId: string;
    timestamp: string;
    processingTimeMs: number;
  };
}

export interface RecommendationResult {
  recommendations: Array<{
    movie: { id: number; title: string; mediaType?: string };
    confidence: number;
    reason: string;
    tags: string[];
  }>;
  enrichedMovies: Array<{
    id: number;
    mediaType?: string;
    title: string;
    overview: string;
    releaseDate: string;
    posterPath: string | null;
    backdropPath: string | null;
    voteAverage: number;
    genres: Array<{ id: number; name: string }>;
  }>;
  provider: string;
  model: string;
  processingTimeMs: number;
  tokensUsed?: number;
}

/**
 * Request movie/TV recommendations from the backend.
 */
export async function fetchRecommendations(
  params: RecommendParams,
): Promise<ApiResponse<RecommendationResult>> {
  const response = await fetch(`${API_BASE_URL}/recommend`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      query: params.query,
      apiKey: params.apiKey,
      provider: params.provider,
      model: params.model,
      maxResults: params.maxResults ?? 5,
      language: params.language ?? 'en',
    }),
  });

  const data: ApiResponse<RecommendationResult> = await response.json();
  return data;
}

/**
 * Check if the backend API is healthy.
 */
export async function checkHealth(): Promise<boolean> {
  try {
    const response = await fetch('http://localhost:3001/health', {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    });
    return response.ok;
  } catch {
    return false;
  }
}
