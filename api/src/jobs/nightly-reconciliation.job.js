import { createSyncLog } from '../db/repositories/sync-log.repository.js';
import { backfillOrdersForShopSince } from '../modules/shopify/order-sync.service.js';
import { recalculateOrderCostsRecent } from '../modules/shopify/order-profit.service.js';
import { runPodCostSyncForStores } from './pod-cost-sync.runner.js';
import {
  findShopsForNightlyReconciliation,
  findStoreIdsForPodCron
} from './cron-stores.repository.js';
import logger from '../utils/logger.js';

const JOB_NAME = 'nightly_reconciliation';
const LOOKBACK_HOURS = 48;
const RECALC_DAYS = 2;

/**
 * Nightly: Shopify order backfill (48h), POD cost sync, then per-store profit recalculation for last 2 days.
 */
export async function runNightlyReconciliation() {
  const startedAt = new Date();
  let status = 'success';
  let error_message = null;
  /** @type {Record<string, unknown>} */
  let summary = {};

  try {
    const createdAtMin = new Date(Date.now() - LOOKBACK_HOURS * 60 * 60 * 1000).toISOString();
    const shops = await findShopsForNightlyReconciliation();

    const backfillErrors = [];
    for (const shop of shops) {
      try {
        await backfillOrdersForShopSince(
          shop.id,
          shop.shop_domain,
          shop.access_token,
          createdAtMin
        );
      } catch (err) {
        backfillErrors.push({
          storeId: shop.id,
          message: err.message || String(err)
        });
        logger.warn({ storeId: shop.id, err: err.message }, 'nightly: backfill failed');
      }
    }

    const podResult = await runPodCostSyncForStores({
      loadStoreIds: findStoreIdsForPodCron,
      bypassCooldown: true
    });

    let recalculatedTotal = 0;
    let recalcErrorsTotal = 0;
    for (const shop of shops) {
      const r = await recalculateOrderCostsRecent(shop.id, RECALC_DAYS);
      recalculatedTotal += r.recalculated;
      recalcErrorsTotal += r.errors;
    }

    const durationMs = Date.now() - startedAt.getTime();
    summary = {
      durationMs,
      shopCount: shops.length,
      backfillErrors: backfillErrors.slice(0, 50),
      backfillErrorCount: backfillErrors.length,
      pod: {
        storeCount: podResult.storeCount,
        printifyRuns: podResult.printifyRuns,
        printfulRuns: podResult.printfulRuns,
        printifyMatched: podResult.printifyMatched,
        printfulMatched: podResult.printfulMatched,
        podErrors: podResult.errors.slice(0, 50)
      },
      recalculatedTotal,
      recalcErrorsTotal
    };

    if (
      backfillErrors.length > 0 ||
      podResult.errors.length > 0 ||
      recalcErrorsTotal > 0
    ) {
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
