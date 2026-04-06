import './env-loader.js'; // Load .env first (path relative to api/)
import app from './app.js';
import { testConnection } from './db/index.js';
import { runMigrations } from './db/run-migrations.js';
import logger from './utils/logger.js';
import { startScheduledJobs, stopScheduledJobs } from './jobs/scheduler.js';

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    if (process.env.SKIP_DB_MIGRATIONS === 'true') {
      logger.warn('SKIP_DB_MIGRATIONS=true — skipping database migrations');
    } else {
      runMigrations();
    }
    await testConnection();
    logger.info('Database connection established successfully');

    const server = app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
      const apiUrl = process.env.APP_URL
        ? `${process.env.APP_URL}/api-docs`
        : `http://localhost:${PORT}/api-docs`;
      logger.info(`API documentation available at ${apiUrl}`);
      startScheduledJobs();
    });

    // Keep server reference to prevent premature exit
    server.on('error', (error) => {
      logger.error('Server error:', error);
      process.exit(1);
    });

  } catch (error) {
    logger.error('Unable to start server:', error);
    process.exit(1);
  }
};

process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received: closing server');
  stopScheduledJobs();
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT signal received: closing server');
  stopScheduledJobs();
  process.exit(0);
});

startServer();
