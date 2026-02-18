/**
 * Secure storage abstraction for Chrome extension.
 *
 * Security:
 * - Uses chrome.storage.local (encrypted at rest by Chrome).
 * - API keys are NEVER sent to any server except the user's chosen LLM provider.
 * - No telemetry, no tracking.
 */

const STORAGE_KEYS = {
  API_KEY: 'streammind_api_key',
  PROVIDER: 'streammind_provider',
  MODEL: 'streammind_model',
} as const;

interface StoredConfig {
  apiKey: string;
  provider: string;
  model: string;
}

/**
 * Save BYOK configuration to local storage.
 */
export async function saveStoredConfig(config: StoredConfig): Promise<void> {
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    await chrome.storage.local.set({
      [STORAGE_KEYS.API_KEY]: config.apiKey,
      [STORAGE_KEYS.PROVIDER]: config.provider,
      [STORAGE_KEYS.MODEL]: config.model,
    });
  } else {
    // Fallback for development (non-extension context)
    localStorage.setItem(STORAGE_KEYS.API_KEY, config.apiKey);
    localStorage.setItem(STORAGE_KEYS.PROVIDER, config.provider);
    localStorage.setItem(STORAGE_KEYS.MODEL, config.model);
  }
}

/**
 * Load BYOK configuration from local storage.
 */
export async function loadStoredConfig(): Promise<StoredConfig | null> {
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    const result = await chrome.storage.local.get([
      STORAGE_KEYS.API_KEY,
      STORAGE_KEYS.PROVIDER,
      STORAGE_KEYS.MODEL,
    ]);

    const apiKey = result[STORAGE_KEYS.API_KEY] as string | undefined;
    if (!apiKey) return null;

    return {
      apiKey,
      provider: (result[STORAGE_KEYS.PROVIDER] as string) ?? 'openai',
      model: (result[STORAGE_KEYS.MODEL] as string) ?? 'gpt-4o-mini',
    };
  }

  // Fallback for development
  const apiKey = localStorage.getItem(STORAGE_KEYS.API_KEY);
  if (!apiKey) return null;

  return {
    apiKey,
    provider: localStorage.getItem(STORAGE_KEYS.PROVIDER) ?? 'openai',
    model: localStorage.getItem(STORAGE_KEYS.MODEL) ?? 'gpt-4o-mini',
  };
}

/**
 * Clear all stored configuration.
 */
export async function clearStoredConfig(): Promise<void> {
  if (typeof chrome !== 'undefined' && chrome.storage?.local) {
    await chrome.storage.local.remove([
      STORAGE_KEYS.API_KEY,
      STORAGE_KEYS.PROVIDER,
      STORAGE_KEYS.MODEL,
    ]);
  } else {
    localStorage.removeItem(STORAGE_KEYS.API_KEY);
    localStorage.removeItem(STORAGE_KEYS.PROVIDER);
    localStorage.removeItem(STORAGE_KEYS.MODEL);
  }
}
