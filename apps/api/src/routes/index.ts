import type { FastifyInstance } from 'fastify';
import type { AppConfig } from '@streammind/shared-types';
import { healthRoute } from './health.js';
import { recommendRoute } from './recommend.js';

/**
 * Register all API routes.
 *
 * Route structure:
 *   GET  /health       — Health check
 *   POST /api/recommend — Generate recommendations
 */
export function registerRoutes(app: FastifyInstance, config: AppConfig): void {
  // Health check — no auth required
  healthRoute(app);

  // API routes — grouped under /api prefix
  app.register(
    async (api) => {
      recommendRoute(api, config);
    },
    { prefix: '/api' },
  );
}
