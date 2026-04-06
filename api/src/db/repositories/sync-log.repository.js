import SyncLog from '../models/sync-log-model.js';
import logger from '../../utils/logger.js';

/**
 * @param {object} row
 * @param {string} row.job_name
 * @param {Date} row.started_at
 * @param {Date} [row.finished_at]
 * @param {'success'|'partial'|'failed'} row.status
 * @param {object} [row.summary]
 * @param {string|null} [row.error_message]
 */
export async function createSyncLog(row) {
  return await SyncLog.create(row);
}

/**
 * Persist a row when a merchant triggers POD sync from the API (UI). Does not throw — logs DB errors only.
 * @param {object} p
 * @param {'printify'|'printful'} p.provider
 * @param {string} p.storeId
 * @param {Date} p.startedAt
 * @param {'success'|'partial'|'failed'} p.status
 * @param {object} [p.summary]
 * @param {string|null} [p.error_message]
 */
export async function recordManualIntegrationSyncLog(p) {
  try {
    await createSyncLog({
      job_name: `manual_${p.provider}_sync`,
      started_at: p.startedAt,
      finished_at: new Date(),
      status: p.status,
      summary: { store_id: p.storeId, ...(p.summary || {}) },
      error_message: p.error_message ?? null
    });
  } catch (err) {
    logger.error('sync_logs: failed to record manual integration sync', {
      provider: p.provider,
      storeId: p.storeId,
      error: err.message
    });
  }
}

export default { createSyncLog, recordManualIntegrationSyncLog };
