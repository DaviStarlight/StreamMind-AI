import { useState, useEffect, useCallback } from 'react';
import { loadStoredConfig, saveStoredConfig, clearStoredConfig } from '../lib/storage';

/**
 * Hook for managing BYOK API key state.
 *
 * Handles:
 * - Loading saved config on mount
 * - Saving new config
 * - Clearing config (disconnect)
 */
export function useApiKey() {
  const [apiKey, setApiKey] = useState<string>('');
  const [provider, setProvider] = useState<string>('openai');
  const [model, setModel] = useState<string>('gpt-4o-mini');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStoredConfig()
      .then((config) => {
        if (config) {
          setApiKey(config.apiKey);
          setProvider(config.provider);
          setModel(config.model);
        }
      })
      .finally(() => setIsLoading(false));
  }, []);

  const saveConfig = useCallback(
    async (newKey: string, newProvider: string, newModel: string) => {
      await saveStoredConfig({
        apiKey: newKey,
        provider: newProvider,
        model: newModel,
      });
      setApiKey(newKey);
      setProvider(newProvider);
      setModel(newModel);
    },
    [],
  );

  const clearConfig = useCallback(async () => {
    await clearStoredConfig();
    setApiKey('');
    setProvider('openai');
    setModel('gpt-4o-mini');
  }, []);

  return { apiKey, provider, model, saveConfig, clearConfig, isLoading };
}
