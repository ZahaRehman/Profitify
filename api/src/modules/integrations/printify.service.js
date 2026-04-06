import { createPrintifyClient, parsePrintifyOrderCosts } from './printify.client.js';
import * as podConnectionRepo from './pod-connection.repository.js';
import { updateOrderCostFromPOD } from '../../db/repositories/order-cost.repository.js';
import logger from '../../utils/logger.js';

const SYNC_COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes

export async function connect(storeId, apiKey, printifyShopId = null) {
  if (!apiKey || typeof apiKey !== 'string' || !apiKey.trim()) {
    throw new Error('API key is required');
  }
  const token = apiKey.trim();

  const client = createPrintifyClient(token);
  let shops;
  try {
    shops = await client.getShops();
  } catch (err) {
    const status = err.response?.status;
    const msg = err.response?.data?.message ?? err.message;
    if (status === 401) throw new Error('Invalid API key. Please check the token and try again.');
    if (status === 429) throw new Error('Printify rate limit exceeded. Please try again in a few minutes.');
    throw new Error(msg || 'Failed to validate Printify API key');
  }

  if (!Array.isArray(shops) || shops.length === 0) {
    throw new Error('No Printify shops found for this API key');
  }

  let chosenShopId = printifyShopId;
  if (!chosenShopId && shops.length === 1) {
    chosenShopId = String(shops[0].id ?? shops[0]._id ?? shops[0]);
  }
  if (!chosenShopId && shops.length > 1) {
    throw new Error('Multiple Printify shops found. Please specify printifyShopId.');
  }
  if (!chosenShopId) {
    chosenShopId = String(shops[0].id ?? shops[0]._id ?? shops[0]);
  }

  const row = await podConnectionRepo.upsertPrintify(storeId, token, String(chosenShopId));

  const appUrl = process.env.APP_URL?.replace(/\/$/, '');
  const webhookSecret = process.env.PRINTIFY_WEBHOOK_SECRET;
  if (appUrl) {
    try {
      const existing = await client.getWebhooks(chosenShopId);
      const webhookUrl = `${appUrl}/api/webhooks/printify`;
      const hasFor = (topic) => Array.isArray(existing) && existing.some(w => w.topic === topic && w.url === webhookUrl);
      for (const topic of ['order:created', 'order:updated']) {
        if (hasFor(topic)) continue;
        try {
          await client.createWebhook(chosenShopId, { topic, url: webhookUrl, secret: webhookSecret || undefined });
        } catch (err) {
          logger.warn({ err, topic, printifyShopId: chosenShopId }, 'Printify connect: webhook create failed');
        }
      }
    } catch (err) {
      logger.warn({ err, printifyShopId: chosenShopId }, 'Printify connect: webhook list failed');
    }
  }

  return toStatus(row);
}

export async function disconnect(storeId) {
  const connection = await podConnectionRepo.getByStoreAndProviderWithKey(storeId, podConnectionRepo.PROVIDER_PRINTIFY);
  if (connection?.printify_shop_id) {
    const appUrl = process.env.APP_URL?.replace(/\/$/, '');
    if (appUrl) {
      try {
        const client = createPrintifyClient(connection.decryptedApiKey);
        const webhooks = await client.getWebhooks(connection.printify_shop_id);
        const webhookUrl = `${appUrl}/api/webhooks/printify`;
        let host;
        try {
          host = new URL(appUrl).host;
        } catch {
          host = '';
        }
        if (host && Array.isArray(webhooks)) {
          for (const w of webhooks) {
            if (w.url === webhookUrl) {
              try {
                await client.deleteWebhook(connection.printify_shop_id, w.id, host);
              } catch (err) {
                logger.warn({ err, webhookId: w.id }, 'Printify disconnect: webhook delete failed');
              }
            }
          }
        }
      } catch (err) {
        logger.warn({ err, storeId }, 'Printify disconnect: webhook list failed');
      }
    }
  }
  await podConnectionRepo.disconnect(storeId, podConnectionRepo.PROVIDER_PRINTIFY);
  return { connected: false };
}

/**
 * Get connection status (no api_key).
 */
export async function getStatus(storeId) {
  const row = await podConnectionRepo.getByStoreAndProvider(storeId, podConnectionRepo.PROVIDER_PRINTIFY);
  if (!row) return { connected: false };
  return toStatus(row);
}

/**
 * Sync costs from Printify: fetch orders, match to order_costs, update and recalc profit.
 * Rate limited to once per 5 minutes per store (unless options.bypassCooldown for scheduled jobs).
 */
export async function syncCosts(storeId, options = {}) {
  const bypassCooldown = Boolean(options.bypassCooldown);
  const connection = await podConnectionRepo.getByStoreAndProviderWithKey(storeId, podConnectionRepo.PROVIDER_PRINTIFY);
  if (!connection) {
    throw new Error('Printify is not connected for this store');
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

  const client = createPrintifyClient(connection.decryptedApiKey);
  const printifyShopId = connection.printify_shop_id;

  try {
    let page = 1;
    let matched = 0;
    let hasMore = true;

    while (hasMore) {
      const { orders, hasMore: more } = await client.getOrders(printifyShopId, { page, limit: 10 });
      hasMore = more;

      for (const pOrder of orders) {
        const { cogs_total, shipping_cost, file_digitization_cost, shop_order_id } = parsePrintifyOrderCosts(pOrder);
        if (!shop_order_id) continue;

        try {
          const updated = await updateOrderCostFromPOD(storeId, shop_order_id, {
            cogs_total,
            shipping_cost,
            file_digitization_cost,
            cogs_source: 'printify',
            shipping_cost_source: 'printify',
            pod_order_id: String(pOrder.id ?? pOrder._id ?? '')
          });
          if (updated) matched += 1;
        } catch (err) {
          logger.warn('Printify sync: failed to update order cost', {
            storeId,
            shop_order_id,
            error: err.message
          });
        }
      }

      page += 1;
    }

    await podConnectionRepo.updateSyncStatus(connection.id, {
      last_synced_at: new Date(),
      sync_status: 'idle',
      sync_error_message: null
    });

    const status = await getStatus(storeId);
    return { ...status, matched };
  } catch (err) {
    const message = err.response?.data?.message ?? err.message;
    await podConnectionRepo.updateSyncStatus(connection.id, {
      sync_status: 'error',
      sync_error_message: message
    });
    if (err.code === 'RATE_LIMITED') throw err;
    throw new Error(message || 'Printify sync failed');
  }
}

/**
 * Return list of shops for an API key (validate only, no save). For frontend "select shop" flow.
 */
export async function listShopsForToken(apiKey) {
  if (!apiKey || typeof apiKey !== 'string' || !apiKey.trim()) {
    throw new Error('API key is required');
  }
  const client = createPrintifyClient(apiKey.trim());
  const shops = await client.getShops();
  return Array.isArray(shops) ? shops.map(s => ({ id: String(s.id ?? s._id ?? s), title: s.title ?? s.name ?? 'Shop' })) : [];
}

function toStatus(row) {
  return {
    connected: true,
    printify_shop_id: row.printify_shop_id,
    last_synced_at: row.last_synced_at,
    sync_status: row.sync_status ?? 'idle',
    sync_error_message: row.sync_error_message ?? null
  };
}

export default { connect, disconnect, getStatus, syncCosts, listShopsForToken };
