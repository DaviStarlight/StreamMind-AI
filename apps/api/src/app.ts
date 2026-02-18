import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import type { AppConfig } from '@streammind/shared-types';

/**
 * Create and configure the Fastify application instance.
 *
 * Applies:
 * - CORS (scoped to extension origin)
 * - Helmet (security headers)
 * - Rate limiting
 * - JSON body parser settings
 * - Structured logging
 */
export async function createApp(config: AppConfig) {
  const app = Fastify({
    logger: {
      level: config.server.logLevel,
      transport:
        config.server.nodeEnv === 'development'
          ? { target: 'pino-pretty', options: { colorize: true } }
          : undefined,
    },
    bodyLimit: 1048576, // 1MB
  });

  // ─── Security Plugins ─────────────────────

  await app.register(cors, {
    origin: config.security.corsOrigin,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: false,
  });

  await app.register(helmet, {
    contentSecurityPolicy: false, // API-only — no HTML served
  });

  await app.register(rateLimit, {
    max: config.security.rateLimitMax,
    timeWindow: config.security.rateLimitWindowMs,
  });

  return app;
}
