import {
  ServerConfigSchema,
  TMDBConfigSchema,
  SecurityConfigSchema,
} from '@streammind/shared-types';
import type { AppConfig } from '@streammind/shared-types';

/**
 * Load and validate application configuration from environment variables.
 *
 * Fail-fast strategy: if required config is missing, the app
 * crashes on startup with a clear error message.
 *
 * Security:
 * - API keys are NEVER logged.
 * - Only validated, typed config is returned.
 */
export function loadConfig(): AppConfig {
  const server = ServerConfigSchema.parse({
    port: process.env['PORT'],
    host: process.env['HOST'],
    nodeEnv: process.env['NODE_ENV'],
    logLevel: process.env['LOG_LEVEL'],
  });

  const tmdb = TMDBConfigSchema.parse({
    apiKey: process.env['TMDB_API_KEY'],
    baseUrl: process.env['TMDB_BASE_URL'],
  });

  const security = SecurityConfigSchema.parse({
    corsOrigin: process.env['CORS_ORIGIN'],
    rateLimitMax: process.env['RATE_LIMIT_MAX'],
    rateLimitWindowMs: process.env['RATE_LIMIT_WINDOW_MS'],
  });

  return { server, tmdb, security };
}
