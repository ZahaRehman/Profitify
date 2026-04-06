import * as podConnectionRepo from '../modules/integrations/pod-connection.repository.js';
import * as printifyService from '../modules/integrations/printify.service.js';
import * as printfulService from '../modules/integrations/printful.service.js';
import logger from '../utils/logger.js';

const STAGGER_MS_DEFAULT = 350;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Run Printify then Printful POD cost sync for each subscribed store with an active POD connection.
 * @param {object} [options]
 * @param {boolean} [options.bypassCooldown=true]
 * @param {number} [options.staggerMs=350]
 * @param {string[]} [options.storeIds] - if omitted, loads via loadStoreIds()
 * @param {() => Promise<string[]>} [options.loadStoreIds]
 * @returns {Promise<{ storeCount: number, printifyRuns: number, printfulRuns: number, printifyMatched: number, printfulMatched: number, errors: Array<{ storeId: string, provider?: string, message: string }> }>}
 */
export async function runPodCostSyncForStores(options = {}) {
  const bypassCooldown = options.bypassCooldown !== false;
  const staggerMs = options.staggerMs ?? STAGGER_MS_DEFAULT;
  const loadStoreIds = options.loadStoreIds;
  const storeIds =
    options.storeIds ?? (loadStoreIds ? await loadStoreIds() : []);

  const errors = [];
  let printifyRuns = 0;
  let printfulRuns = 0;
  let printifyMatched = 0;
  let printfulMatched = 0;

  for (let i = 0; i < storeIds.length; i += 1) {
    const storeId = storeIds[i];
    if (i > 0 && staggerMs > 0) await sleep(staggerMs);

    const printifyConn = await podConnectionRepo.getByStoreAndProviderWithKey(
      storeId,
      podConnectionRepo.PROVIDER_PRINTIFY
    );
    if (printifyConn) {
      try {
        const r = await printifyService.syncCosts(storeId, { bypassCooldown });
        printifyRuns += 1;
        printifyMatched += Number(r.matched || 0);
      } catch (err) {
        errors.push({
          storeId,
          provider: 'printify',
          message: err.message || String(err)
        });
        logger.warn({ storeId, err: err.message }, 'POD sync: Printify failed');
      }
    }

    const printfulConn = await podConnectionRepo.getByStoreAndProviderWithKey(
      storeId,
      podConnectionRepo.PROVIDER_PRINTFUL
    );
    if (printfulConn) {
      try {
        const r = await printfulService.syncCosts(storeId, { bypassCooldown });
        printfulRuns += 1;
        printfulMatched += Number(r.matched || 0);
      } catch (err) {
        errors.push({
          storeId,
          provider: 'printful',
          message: err.message || String(err)
        });
        logger.warn({ storeId, err: err.message }, 'POD sync: Printful failed');
      }
    }
  }

  return {
    storeCount: storeIds.length,
    printifyRuns,
    printfulRuns,
    printifyMatched,
    printfulMatched,
    errors
  };
}
