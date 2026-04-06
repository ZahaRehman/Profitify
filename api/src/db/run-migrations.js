import { execSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import logger from '../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const apiRoot = path.resolve(__dirname, '..', '..');

/**
 * Runs Sequelize CLI migrations (uses .sequelizerc + src/db/config.cjs).
 * Idempotent: already-applied migrations are skipped via SequelizeMeta.
 */
export function runMigrations() {
  logger.info('Running database migrations...');
  execSync('npm run migrate', {
    cwd: apiRoot,
    stdio: 'inherit',
    env: process.env,
    shell: true
  });
  logger.info('Database migrations finished');
}
