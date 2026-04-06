import crypto from 'crypto';
import { createPrintifyClient, parsePrintifyOrderCosts } from './printify.client.js';
import * as podConnectionRepo from './pod-connection.repository.js';
import { updateOrderCostFromPOD } from '../../db/repositories/order-cost.repository.js';
import logger from '../../utils/logger.js';

const ORDER_TOPICS = new Set(['order:created', 'order:updated']);

export function verifyPrintifySignature(rawBody, signatureHeader, secret) {
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('PRINTIFY_WEBHOOK_SECRET is required in production');
    }
    logger.warn('Printify webhook: no PRINTIFY_WEBHOOK_SECRET set, skipping signature verification');
    return true;
  }
  if (!signatureHeader || typeof signatureHeader !== 'string') {
    throw new Error('Missing X-Pfy-Signature');
  }
  const match = signatureHeader.trim().match(/^sha256=([a-f0-9]+)$/i);
  if (!match) {
    throw new Error('Invalid X-Pfy-Signature format');
  }
  const receivedHex = match[1];
  const payload = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody), 'utf8');
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(payload);
  const computedHex = hmac.digest('hex');
  if (receivedHex.length !== computedHex.length) {
    throw new Error('Signature mismatch');
  }
  const receivedBuf = Buffer.from(receivedHex, 'hex');
  const computedBuf = Buffer.from(computedHex, 'hex');
  if (!crypto.timingSafeEqual(receivedBuf, computedBuf)) {
    throw new Error('Signature mismatch');
  }
  return true;
}

export async function processWebhook(rawBody, signatureHeader) {
  if (!rawBody || (Buffer.isBuffer(rawBody) && rawBody.length === 0)) {
    logger.warn('Printify webhook: empty body (ensure APP_URL is correct and /api/webhooks uses express.raw for application/json)');
    return;
  }

  const secret = process.env.PRINTIFY_WEBHOOK_SECRET;
  verifyPrintifySignature(rawBody, signatureHeader, secret);

  let payload;
  try {
    const body = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody);
    payload = JSON.parse(body);
  } catch (e) {
    logger.warn({ err: e.message }, 'Printify webhook: invalid JSON body');
    return;
  }

  const type = payload?.type;
  const resource = payload?.resource;
  const orderId = resource?.id;
  const shopId = resource?.data?.shop_id;

  if (!ORDER_TOPICS.has(type) || !orderId || shopId == null) {
    logger.info(
      { type, orderId: orderId ?? null, shopId: shopId ?? null, hasResource: Boolean(resource) },
      'Printify webhook: skipped (unsupported type or missing order/shop id)'
    );
    return;
  }

  const connection = await podConnectionRepo.getByPrintifyShopIdWithKey(String(shopId));
  if (!connection) {
    logger.info({ shopId, orderId }, 'Printify webhook: skipped (no active connection for this Printify shop)');
    return;
  }

  const printifyShopId = connection.printify_shop_id;
  const storeId = connection.store_id;
  const client = createPrintifyClient(connection.decryptedApiKey);

  let order;
  try {
    order = await client.getOrder(printifyShopId, orderId);
  } catch (err) {
    logger.warn({ err, orderId, printifyShopId }, 'Printify webhook: failed to fetch order');
    return;
  }

  const costs = parsePrintifyOrderCosts(order);
  const shopOrderId = costs.shop_order_id;
  if (!shopOrderId) {
    logger.info({ orderId, printifyShopId }, 'Printify webhook: skipped (no shop_order_id in Printify order)');
    return;
  }

  try {
    await updateOrderCostFromPOD(storeId, shopOrderId, {
      cogs_total: costs.cogs_total,
      shipping_cost: costs.shipping_cost,
      file_digitization_cost: costs.file_digitization_cost,
      cogs_source: 'printify',
      shipping_cost_source: 'printify',
      pod_order_id: orderId
    });
    logger.info(
      { storeId, shopOrderId, orderId, cogs_total: costs.cogs_total, shipping_cost: costs.shipping_cost },
      'Printify webhook: order cost updated'
    );
  } catch (err) {
    logger.warn({ err, storeId, shopOrderId }, 'Printify webhook: failed to update order cost');
  }
}
