import shopifyRepository from './shopify.repository.js';
import orderRepository from './order.repository.js';
import { persistOrderForStore } from './order-sync.service.js';
import { upsertOrderCosts } from './order-profit.service.js';
import logger from '../../utils/logger.js';

async function withShopsForDomain(domain, data, logContext, handler) {
  if (!domain) {
    logger.warn(`${logContext}: missing shop domain`, { keys: Object.keys(data) });
    return { message: 'ignored: no shop domain' };
  }
  const shops = await shopifyRepository.getActiveShopsByDomain(domain);
  if (shops.length === 0) {
    logger.warn(`${logContext}: no active shop for domain`, { shopDomain: domain });
    return { message: 'ignored: no connected shop' };
  }
  for (const shop of shops) {
    await handler(shop, domain);
  }
  return { message: 'ok' };
}

export async function handleOrdersCreate(data, shopDomain) {
  return handleOrderPayload(data, shopDomain);
}

export async function handleOrdersUpdated(data, shopDomain) {
  return handleOrderPayload(data, shopDomain);
}

async function handleOrderPayload(data, shopDomain) {
  const domain = shopDomain || data.shop_domain || data.domain;
  return withShopsForDomain(domain, data, 'Order webhook', async (shop, _domain) => {
    try {
      await persistOrderForStore(shop.id, data);
    } catch (err) {
      logger.error('Order webhook: persist failed', { shopId: shop.id, shopDomain: domain, error: err.message });
    }
  });
}

export async function handleRefundsCreate(data, shopDomain) {
  const domain = shopDomain || data.shop_domain || data.domain;
  const shopifyOrderId = data.order_id != null ? String(data.order_id) : (data.order?.id != null ? String(data.order.id) : null);
  if (!shopifyOrderId) {
    logger.warn('Refund webhook: missing order_id', { keys: Object.keys(data) });
    return { message: 'ignored: no order_id' };
  }
  const amount = parseRefundAmount(data);
  const processed_at = data.created_at ?? data.processed_at ?? new Date();
  const shopifyRefundId = data.id != null ? String(data.id) : null;
  return withShopsForDomain(domain, data, 'Refund webhook', async (shop) => {
    try {
      const order = await orderRepository.findOrderByStoreAndShopifyId(shop.id, shopifyOrderId);
      if (!order) {
        logger.warn('Refund webhook: order not found', { shopId: shop.id, shopifyOrderId });
        return;
      }
      await orderRepository.createRefund(order.id, {
        amount,
        processed_at,
        shopify_refund_id: shopifyRefundId
      });
      await upsertOrderCosts(shop.id, order.id).catch(err => {
        logger.error('Refund webhook: upsertOrderCosts failed', { shopId: shop.id, orderId: order.id, error: err.message });
      });
    } catch (err) {
      logger.error('Refund webhook: create failed', { shopId: shop.id, shopifyOrderId, error: err.message });
    }
  });
}

function parseRefundAmount(data) {
  if (data.total != null) return parseFloat(data.total);
  if (data.amount != null) return parseFloat(data.amount);
  if (Array.isArray(data.transactions) && data.transactions.length > 0) {
    const sum = data.transactions.reduce((acc, t) => acc + (parseFloat(t.amount) || 0), 0);
    return sum || null;
  }
  return null;
}
