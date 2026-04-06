import sequelize from '../db/index.js';
import { QueryTypes } from 'sequelize';
import logger from '../utils/logger.js';

/**
 * Try to acquire a Postgres advisory lock (cluster-wide). Uses hashtext for stable int keys.
 * @param {string} name
 * @returns {Promise<boolean>}
 */
export async function tryAcquireCronLock(name) {
  const [row] = await sequelize.query(
    `SELECT pg_try_advisory_lock(hashtext(:name)) AS ok`,
    {
      replacements: { name },
      type: QueryTypes.SELECT
    }
  );
  const ok = row?.ok === true;
  if (!ok) {
    logger.info({ name }, 'cron: advisory lock not acquired, skipping run');
  }
  return ok;
}

/**
 * @param {string} name
 */
export async function releaseCronLock(name) {
  await sequelize.query(`SELECT pg_advisory_unlock(hashtext(:name))`, {
    replacements: { name }
  });
}
