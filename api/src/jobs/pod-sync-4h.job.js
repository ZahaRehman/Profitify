import { createSyncLog } from '../db/repositories/sync-log.repository.js';
import { runPodCostSyncForStores } from './pod-cost-sync.runner.js';
import { findStoreIdsForPodCron } from './cron-stores.repository.js';
import logger from '../utils/logger.js';

const JOB_NAME = 'pod_sync_4h';

/**
 * Scheduled job: sync Printful/Printify order costs for all subscribed stores with POD (bypasses UI cooldown).
 */
export async function runPodSync4h() {
  const startedAt = new Date();
  let status = 'success';
  let error_message = null;
  /** @type {Record<string, unknown>} */
  let summary = {};

  try {
    const result = await runPodCostSyncForStores({
      loadStoreIds: findStoreIdsForPodCron,
      bypassCooldown: true
    });
    const durationMs = Date.now() - startedAt.getTime();
    summary = {
      durationMs,
      storeCount: result.storeCount,
      printifyRuns: result.printifyRuns,
      printfulRuns: result.printfulRuns,
      printifyMatched: result.printifyMatched,
      printfulMatched: result.printfulMatched,
      errorCount: result.errors.length,
      errors: result.errors.slice(0, 50)
    };
    if (result.errors.length > 0) {
      status = 'partial';
    }
    logger.info({ job: JOB_NAME, status, ...summary }, 'scheduled job finished');
  } catch (err) {
    status = 'failed';
    error_message = err.message || String(err);
    summary = {
      durationMs: Date.now() - startedAt.getTime(),
      error: error_message
    };
    logger.error({ job: JOB_NAME, err: error_message }, 'scheduled job failed');
  }

  await createSyncLog({
    job_name: JOB_NAME,
    started_at: startedAt,
    finished_at: new Date(),
    status,
    summary,
    error_message
  });
}
