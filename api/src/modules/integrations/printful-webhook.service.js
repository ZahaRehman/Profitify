import { parsePrintfulOrderCosts } from './printful.client.js';
import * as podConnectionRepo from './pod-connection.repository.js';
import { findOrderCost, findOrderCostByOrderNumber, updateOrderCostFromPOD } from '../../db/repositories/order-cost.repository.js';
import logger from '../../utils/logger.js';

const ORDER_TYPES = new Set(['order_created', 'order_updated']);

export async function processWebhook(rawBody) {
  let payload;
  try {
    const body = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody);
    payload = JSON.parse(body);
    if (!payload || typeof payload !== 'object') {
      logger.warn('Printful webhook: invalid payload');
      return;
    }
  } catch (err) {
    logger.warn({ err: err?.message }, 'Printful webhook: invalid JSON body');
    return;
  }

  const type = payload?.type;
  const printfulStoreId = payload?.store;
  const data = payload?.data ?? {};
  const order = data?.order;

  logger.info('Printful webhook: parsed payload', { type, printfulStoreId, hasOrder: !!order });

  if (!ORDER_TYPES.has(type) || printfulStoreId == null || !order) {
    logger.info('Printful webhook: skipped', {
      reason: !ORDER_TYPES.has(type) ? 'unhandled_type' : printfulStoreId == null ? 'no_store' : 'no_order'
    });
    return;
  }

  const connection = await podConnectionRepo.getByPrintfulStoreIdWithKey(String(printfulStoreId));
  if (!connection) {
    logger.info('Printful webhook: skipped', { reason: 'no_connection', printfulStoreId });
    return;
  }

  const storeId = connection.store_id;
  const costs = parsePrintfulOrderCosts(order);
  const externalId = order?.external_id != null ? String(order.external_id).trim() : null;

  if (!externalId) {
    logger.info('Printful webhook: skipped', { reason: 'no_external_id' });
    return;
  }

  // Printful external_id can be Shopify order ID or order number (#1047). Try both.
  let row = await findOrderCost(storeId, externalId);
  if (!row) {
    row = await findOrderCostByOrderNumber(storeId, externalId);
  }
  if (!row) {
    logger.info('Printful webhook: no matching order_costs', { storeId, externalId });
    return;
  }

  const shopifyOrderId = row.shopify_order_id;

  try {
    await updateOrderCostFromPOD(storeId, shopifyOrderId, {
      cogs_total: costs.cogs_total,
      shipping_cost: costs.shipping_cost,
      file_digitization_cost: costs.file_digitization_cost,
      cogs_source: 'printful',
      shipping_cost_source: 'printful',
      pod_order_id: String(order.id ?? order._id ?? '')
    });
    logger.info('Printful webhook: order cost updated', {
      storeId,
      shopifyOrderId,
      externalId,
      cogs_total: costs.cogs_total,
      shipping_cost: costs.shipping_cost
    });
  } catch (err) {
    logger.warn({ err, storeId, shopifyOrderId }, 'Printful webhook: failed to update order cost');
  }
}
