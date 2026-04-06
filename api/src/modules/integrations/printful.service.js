import { createPrintfulClient, parsePrintfulOrderCosts } from './printful.client.js';
import * as podConnectionRepo from './pod-connection.repository.js';
import { findOrderCost, findOrderCostByOrderNumber, updateOrderCostFromPOD } from '../../db/repositories/order-cost.repository.js';
import logger from '../../utils/logger.js';

const SYNC_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes

export async function connect(storeId, apiKey, printfulStoreId = null) {
  if (!apiKey || typeof apiKey !== 'string' || !apiKey.trim()) {
    throw new Error('API key is required');
  }
  const token = apiKey.trim();

  const client = createPrintfulClient(token);
  let stores;
  try {
    stores = await client.getStores();
  } catch (err) {
    const status = err.response?.status;
    const msg = err.response?.data?.result ?? err.message;
    if (status === 401) throw new Error('Invalid API key. Please check the token and try again.');
    if (status === 429) throw new Error('Printful rate limit exceeded. Please try again in a few minutes.');
    throw new Error(msg || 'Failed to validate Printful API key');
  }

  if (!Array.isArray(stores) || stores.length === 0) {
    throw new Error('No Printful stores found for this API key');
  }

  let chosenStoreId = printfulStoreId;
  if (!chosenStoreId && stores.length === 1) {
    chosenStoreId = String(stores[0].id ?? stores[0]);
  }
  if (!chosenStoreId && stores.length > 1) {
    throw new Error('Multiple Printful stores found. Please specify printfulStoreId.');
  }
  if (!chosenStoreId) {
    chosenStoreId = String(stores[0].id ?? stores[0]);
  }

  const row = await podConnectionRepo.upsertPrintful(storeId, token, String(chosenStoreId));

  const appUrl = process.env.APP_URL?.replace(/\/$/, '');
  if (appUrl) {
    try {
      const storeClient = createPrintfulClient(token, chosenStoreId);
      const webhookUrl = `${appUrl}/api/webhooks/printful`;
      await storeClient.createWebhook({
        url: webhookUrl,
        types: ['order_created', 'order_updated']
      });
    } catch (err) {
      logger.warn({ err, printfulStoreId: chosenStoreId }, 'Printful connect: webhook create failed');
    }
  }

  return toStatus(row);
}

export async function disconnect(storeId) {
  const connection = await podConnectionRepo.getByStoreAndProviderWithKey(storeId, podConnectionRepo.PROVIDER_PRINTFUL);
  if (connection?.printful_store_id) {
    try {
      const client = createPrintfulClient(connection.decryptedApiKey, connection.printful_store_id);
      await client.deleteWebhooks();
    } catch (err) {
      logger.warn({ err, storeId }, 'Printful disconnect: webhook delete failed');
    }
  }
  await podConnectionRepo.disconnect(storeId, podConnectionRepo.PROVIDER_PRINTFUL);
  return { connected: false };
}

/**
 * Get connection status (no api_key).
 */
export async function getStatus(storeId) {
  const row = await podConnectionRepo.getByStoreAndProvider(storeId, podConnectionRepo.PROVIDER_PRINTFUL);
  if (!row) return { connected: false };
  return toStatus(row);
}

/**
 * Sync costs from Printful: fetch orders, match to order_costs, update and recalc profit.
 * Rate limited to once per 5 minutes per store (unless options.bypassCooldown for scheduled jobs).
 */
export async function syncCosts(storeId, options = {}) {
  const bypassCooldown = Boolean(options.bypassCooldown);
  const connection = await podConnectionRepo.getByStoreAndProviderWithKey(storeId, podConnectionRepo.PROVIDER_PRINTFUL);
  if (!connection) {
    throw new Error('Printful is not connected for this store');
  }

  const lastSynced = connection.last_synced_at ? new Date(connection.last_synced_at).getTime() : 0;
  if (!bypassCooldown && Date.now() - lastSynced < SYNC_COOLDOWN_MS) {
    const err = new Error('Sync is rate limited. Please try again in a few minutes.');
    err.code = 'RATE_LIMITED';
    throw err;
  }

  await podConnectionRepo.updateSyncStatus(connection.id, {
    sync_status: 'syncing',
    sync_error_message: null
  });

  const client = createPrintfulClient(connection.decryptedApiKey, connection.printful_store_id);

  try {
    let offset = 0;
    let matched = 0;
    const limit = 100;
    let hasMore = true;

    while (hasMore) {
      const { orders, hasMore: more } = await client.getOrders({ offset, limit });
      hasMore = more;

      for (const pfOrder of orders) {
        const { cogs_total, shipping_cost, file_digitization_cost, shop_order_id } = parsePrintfulOrderCosts(pfOrder);
        const externalId = shop_order_id;
        if (!externalId) continue;

        // Printful external_id can be Shopify order ID or order number (#1047). Try both.
        let row = await findOrderCost(storeId, externalId);
        if (!row) row = await findOrderCostByOrderNumber(storeId, externalId);
        if (!row) continue;

        try {
          const updated = await updateOrderCostFromPOD(storeId, row.shopify_order_id, {
            cogs_total,
            shipping_cost,
            file_digitization_cost,
            cogs_source: 'printful',
            shipping_cost_source: 'printful',
            pod_order_id: String(pfOrder.id ?? pfOrder._id ?? '')
          });
          if (updated) matched += 1;
        } catch (err) {
          logger.warn('Printful sync: failed to update order cost', {
            storeId,
            externalId,
            error: err.message
          });
        }
      }

      offset += orders.length;
    }

    await podConnectionRepo.updateSyncStatus(connection.id, {
      last_synced_at: new Date(),
      sync_status: 'idle',
      sync_error_message: null
    });

    const status = await getStatus(storeId);
    return { ...status, matched };
  } catch (err) {
    const message = err.response?.data?.result ?? err.message;
    await podConnectionRepo.updateSyncStatus(connection.id, {
      sync_status: 'error',
      sync_error_message: message
    });
    if (err.code === 'RATE_LIMITED') throw err;
    throw new Error(message || 'Printful sync failed');
  }
}

/**
 * Return list of stores for an API key (validate only, no save). For frontend "select store" flow.
 */
export async function listStoresForToken(apiKey) {
  if (!apiKey || typeof apiKey !== 'string' || !apiKey.trim()) {
    throw new Error('API key is required');
  }
  const client = createPrintfulClient(apiKey.trim());
  const stores = await client.getStores();
  return Array.isArray(stores) ? stores.map(s => ({ id: String(s.id ?? s), title: s.name ?? 'Store' })) : [];
}

function toStatus(row) {
  return {
    connected: true,
    printful_store_id: row.printful_store_id,
    last_synced_at: row.last_synced_at,
    sync_status: row.sync_status ?? 'idle',
    sync_error_message: row.sync_error_message ?? null
  };
}

export default { connect, disconnect, getStatus, syncCosts, listStoresForToken };
