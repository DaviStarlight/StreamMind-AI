import 'dotenv/config';
import { loadConfig } from './config.js';
import { createApp } from './app.js';
import { registerRoutes } from './routes/index.js';

/**
 * Application entry point.
 *
 * Boot sequence:
 * 1. Load and validate environment configuration.
 * 2. Create Fastify instance with plugins.
 * 3. Register API routes.
 * 4. Start listening.
 */
async function main(): Promise<void> {
  // Step 1: Config (fail-fast on invalid env)
  const config = loadConfig();

  // Step 2: Create app
  const app = await createApp(config);

  // Step 3: Register routes
  registerRoutes(app, config);

  // Step 4: Start server
  try {
    const address = await app.listen({
      port: config.server.port,
      host: config.server.host,
    });

    app.log.info(`🚀 StreamMind API running at ${address}`);
    app.log.info(`📊 Environment: ${config.server.nodeEnv}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }

  // Graceful shutdown
  const signals: NodeJS.Signals[] = ['SIGINT', 'SIGTERM'];
  for (const signal of signals) {
    process.on(signal, async () => {
      app.log.info(`Received ${signal}, shutting down gracefully...`);
      await app.close();
      process.exit(0);
    });
  }
}

main().catch((err) => {
  console.error('Fatal error during startup:', err);
  process.exit(1);
});
