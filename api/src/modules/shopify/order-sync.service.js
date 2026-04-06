import axios from 'axios';
import Shop from '../../db/models/shop-model.js';
import orderRepository from './order.repository.js';
import { upsertOrderCosts } from './order-profit.service.js';
import logger from '../../utils/logger.js';
import { SHOPIFY_API_VERSION, BACKFILL_DAYS, MAX_BACKFILL_ORDERS } from './shopify.config.js';
import { parseShopifyOrderDate } from './shopify-order-date.js';

/**
 * Normalize Shopify order payload (REST or webhook) to our schema fields.
 */
function normalizeOrderPayload(order) {
  const id = order.id != null ? String(order.id) : null;
  const orderNumber = order.order_number != null ? String(order.order_number) : (order.name != null ? String(order.name).replace(/^#/, '') : null);
  const lineItems = (order.line_items || []).map(li => ({
    id: li.id,
    shopify_line_item_id: String(li.id),
    sku: li.sku ?? null,
    quantity: li.quantity ?? 1,
    price: parseDecimal(li.price),
    shopify_variant_id: li.variant_id != null ? String(li.variant_id) : null
  }));
  const totalShipping = parseDecimal(order.total_shipping) ?? (order.shipping_lines && order.shipping_lines.length > 0
    ? order.shipping_lines.reduce((sum, sl) => sum + parseFloat(sl.price || 0), 0)
    : null);
  const customerFirstName = order.customer?.first_name ?? null;
  const customerLastName = order.customer?.last_name ?? null;
  return {
    shopify_order_id: id,
    order_number: orderNumber,
    shopify_order_date: parseShopifyOrderDate(order.created_at),
    total_price: parseDecimal(order.total_price),
    total_shipping: Number.isNaN(totalShipping) ? null : totalShipping,
    subtotal_price: parseDecimal(order.subtotal_price),
    total_tax: parseDecimal(order.total_tax),
    currency: order.currency ?? null,
    financial_status: order.financial_status ?? null,
    customer_first_name: customerFirstName,
    customer_last_name: customerLastName,
    line_items: lineItems
  };
}

function parseDecimal(val) {
  if (val == null) return null;
  const n = parseFloat(val);
  return Number.isNaN(n) ? null : n;
}

/**
 * Persist one order (and its line items) for a store. Idempotent.
 */
export async function persistOrderForStore(storeId, orderPayload) {
  const norm = normalizeOrderPayload(orderPayload);
  if (!norm.shopify_order_id) {
    logger.warn('Order payload missing id, skipping', { storeId });
    return null;
  }
  const [order] = await orderRepository.upsertOrder(storeId, norm.shopify_order_id, {
    order_number: norm.order_number,
    shopify_order_date: norm.shopify_order_date,
    total_price: norm.total_price,
    total_shipping: norm.total_shipping,
    subtotal_price: norm.subtotal_price,
    total_tax: norm.total_tax,
    currency: norm.currency,
    financial_status: norm.financial_status,
    customer_first_name: norm.customer_first_name,
    customer_last_name: norm.customer_last_name
  });
  await orderRepository.upsertLineItems(order.id, norm.line_items);
  await upsertOrderCosts(storeId, order.id).catch(err => {
    logger.error('upsertOrderCosts failed', { storeId, orderId: order.id, error: err.message });
  });
  return order;
}

/**
 * Backfill orders for a shop for the last BACKFILL_DAYS calendar days (OAuth initial sync only).
 * Run non-blocking after OAuth. Updates shops.initial_sync_status: in_progress → complete | failed (for UI blocking overlay).
 */
export async function backfillOrdersForShop(shopId, shopDomain, accessToken) {
  await Shop.update(
    {
      initial_sync_status: 'in_progress',
      initial_sync_error: null
    },
    { where: { id: shopId } }
  );

  const baseUrl = `https://${shopDomain}/admin/api/${SHOPIFY_API_VERSION}`;
  const createdMin = new Date();
  createdMin.setDate(createdMin.getDate() - BACKFILL_DAYS);
  const created_at_min = createdMin.toISOString().split('T')[0];

  let totalSaved = 0;
  let nextPageUrl = `${baseUrl}/orders.json?limit=250&status=any&created_at_min=${created_at_min}`;

  try {
    while (nextPageUrl && totalSaved < MAX_BACKFILL_ORDERS) {
      const response = await axios.get(nextPageUrl, {
        headers: {
          'X-Shopify-Access-Token': accessToken,
          'Content-Type': 'application/json'
        }
      });

      const orders = response.data.orders || [];
      for (const order of orders) {
        try {
          await persistOrderForStore(shopId, order);
          totalSaved += 1;
        } catch (err) {
          logger.error('Backfill: failed to persist order', {
            shopId,
            shopifyOrderId: order.id,
            error: err.message
          });
        }
      }

      if (totalSaved >= MAX_BACKFILL_ORDERS) {
        logger.info('Backfill hit order limit', { shopId, shopDomain, limit: MAX_BACKFILL_ORDERS });
        break;
      }
      const link = response.headers.link;
      nextPageUrl = null;
      if (link) {
        const match = link.match(/<([^>]+)>;\s*rel="next"/);
        if (match) nextPageUrl = match[1];
      }
    }

    logger.info('Backfill completed', { shopId, shopDomain, totalSaved });
    await Shop.update(
      {
        initial_sync_status: 'complete',
        initial_sync_completed_at: new Date(),
        initial_sync_error: null
      },
      { where: { id: shopId } }
    );
  } catch (error) {
    logger.error('Backfill failed', {
      shopId,
      shopDomain,
      error: error.message,
      response: error.response?.data
    });
    const msg = String(error.message || 'Sync failed').slice(0, 500);
    await Shop.update(
      {
        initial_sync_status: 'failed',
        initial_sync_error: msg
      },
      { where: { id: shopId } }
    );
  }
}

/**
 * Backfill orders for a shop starting at a given YYYY-MM-DD date.
 * Used to ensure local `orders` + `order_line_items` exist for variant drilldowns.
 *
 * Note: Shopify REST supports created_at_min; we bound the sync by limiting records processed.
 */
export async function backfillOrdersForShopSince(shopId, shopDomain, accessToken, created_at_min, maxOrders = MAX_BACKFILL_ORDERS) {
  if (!created_at_min) return;
  const baseUrl = `https://${shopDomain}/admin/api/${SHOPIFY_API_VERSION}`;

  let totalSaved = 0;
  let nextPageUrl = `${baseUrl}/orders.json?limit=250&status=any&created_at_min=${encodeURIComponent(created_at_min)}`;

  try {
    while (nextPageUrl && totalSaved < maxOrders) {
      const response = await axios.get(nextPageUrl, {
        headers: {
          'X-Shopify-Access-Token': accessToken,
          'Content-Type': 'application/json'
        }
      });

      const orders = response.data.orders || [];
      for (const order of orders) {
        try {
          await persistOrderForStore(shopId, order);
          totalSaved += 1;
        } catch (err) {
          logger.error('BackfillSince: failed to persist order', {
            shopId,
            shopifyOrderId: order.id,
            error: err.message
          });
        }
      }

      if (totalSaved >= maxOrders) {
        logger.info('BackfillSince hit order limit', { shopId, shopDomain, limit: maxOrders });
        break;
      }
      const link = response.headers.link;
      nextPageUrl = null;
      if (link) {
        const match = link.match(/<([^>]+)>;\s*rel="next"/);
        if (match) nextPageUrl = match[1];
      }
    }

    logger.info('BackfillSince completed', { shopId, shopDomain, created_at_min, totalSaved });
  } catch (error) {
    logger.error('BackfillSince failed', {
      shopId,
      shopDomain,
      created_at_min,
      error: error.message,
      response: error.response?.data
    });
  }
}
