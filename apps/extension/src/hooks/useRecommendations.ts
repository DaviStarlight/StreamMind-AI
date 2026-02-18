import { useState, useCallback } from 'react';
import { fetchRecommendations } from '../lib/api-client';
import type { RecommendationResult } from '../lib/api-client';
import { t, type Locale } from '../lib/i18n';

interface UseRecommendationsReturn {
  results: RecommendationResult | null;
  isLoading: boolean;
  error: string | null;
  search: (query: string, maxResults?: number) => Promise<void>;
  clear: () => void;
}

/**
 * Hook for managing recommendation state and API calls.
 */
export function useRecommendations(
  apiKey: string,
  provider: string,
  model: string,
  locale: Locale = 'en',
): UseRecommendationsReturn {
  const [results, setResults] = useState<RecommendationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const search = useCallback(
    async (query: string, maxResults: number = 5) => {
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
          maxResults,
          language: locale === 'pt' ? 'pt-BR' : 'en',
        });

        if (response.success && response.data) {
          setResults(response.data);
        } else {
          setError(response.error?.message ?? t(locale, 'error.recommendations'));
        }
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : t(locale, 'error.network'),
        );
      } finally {
        setIsLoading(false);
      }
    },
    [apiKey, provider, model, locale],
  );

  const clear = useCallback(() => {
    setResults(null);
    setError(null);
  }, []);

  return { results, isLoading, error, search, clear };
}
