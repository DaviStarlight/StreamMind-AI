import { useState, useCallback } from 'react';
import { fetchRecommendations } from '../lib/api-client';
import type { RecommendationResult } from '../lib/api-client';

interface UseRecommendationsReturn {
  results: RecommendationResult | null;
  isLoading: boolean;
  error: string | null;
  search: (query: string) => Promise<void>;
  clear: () => void;
}

/**
 * Hook for managing recommendation state and API calls.
 */
export function useRecommendations(
  apiKey: string,
  provider: string,
  model: string,
): UseRecommendationsReturn {
  const [results, setResults] = useState<RecommendationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(
    async (query: string) => {
      if (!query.trim()) return;

      setIsLoading(true);
      setError(null);
      setResults(null);

      try {
        const response = await fetchRecommendations({
          query: query.trim(),
          apiKey,
          provider,
          model,
        });

        if (response.success && response.data) {
          setResults(response.data);
        } else {
          setError(response.error?.message ?? 'Failed to get recommendations');
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Network error — is the backend running?',
        );
      } finally {
        setIsLoading(false);
      }
    },
    [apiKey, provider, model],
  );

  const clear = useCallback(() => {
    setResults(null);
    setError(null);
  }, []);

  return { results, isLoading, error, search, clear };
}
