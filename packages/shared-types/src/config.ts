import { z } from 'zod';

// ─── Schemas ─────────────────────────────────

/**
 * Server configuration schema — validated at startup.
 * Fail-fast if required environment variables are missing.
 */
export const ServerConfigSchema = z.object({
  port: z.coerce.number().int().min(1).max(65535).default(3001),
  host: z.string().default('0.0.0.0'),
  nodeEnv: z.enum(['development', 'production', 'test']).default('development'),
  logLevel: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
});

/**
 * TMDB configuration schema.
 */
export const TMDBConfigSchema = z.object({
  apiKey: z.string().min(1, 'TMDB_API_KEY is required'),
  baseUrl: z.string().url().default('https://api.themoviedb.org/3'),
});

/**
 * Security configuration schema.
 */
export const SecurityConfigSchema = z.object({
  corsOrigin: z.string().default('chrome-extension://*'),
  rateLimitMax: z.coerce.number().int().min(1).default(100),
  rateLimitWindowMs: z.coerce.number().int().min(1000).default(60000),
});

/**
 * Full application configuration.
 */
export const AppConfigSchema = z.object({
  server: ServerConfigSchema,
  tmdb: TMDBConfigSchema,
  security: SecurityConfigSchema,
});

// ─── Types ───────────────────────────────────

export type ServerConfig = z.infer<typeof ServerConfigSchema>;
export type TMDBConfig = z.infer<typeof TMDBConfigSchema>;
export type SecurityConfig = z.infer<typeof SecurityConfigSchema>;
export type AppConfig = z.infer<typeof AppConfigSchema>;
