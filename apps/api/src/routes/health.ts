import type { FastifyInstance } from 'fastify';

/**
 * Health check endpoint.
 *
 * GET /health
 *
 * Returns service status, version, and uptime.
 * Used by monitoring, load balancers, and the extension.
 */
export function healthRoute(app: FastifyInstance): void {
  app.get('/health', async (_request, reply) => {
    return reply.status(200).send({
      status: 'healthy',
      version: '0.1.0',
      uptime: process.uptime(),
      services: {
        api: 'up',
        tmdb: 'unknown', // TODO: implement TMDB health check
      },
    });
  });
}
