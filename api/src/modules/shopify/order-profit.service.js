import { Order, OrderLineItem, ProductCost } from '../../db/models/index.js';
import { upsertOrderCost } from '../../db/repositories/order-cost.repository.js';
import shopifyService from './shopify.service.js';
import { orderCostDateFromOrderRow } from './shopify-order-date.js';
import logger from '../../utils/logger.js';
import { Op } from 'sequelize';
import {
  PAYMENT_FEE_FIXED,
  GATEWAY_RATE_BY_PLAN,
  SHOPIFY_FEE_RATE_BY_PLAN,
  DEFAULT_PLAN,
  DEFAULT_RECALC_DAYS,
  MAX_RECALC_ORDERS
} from './shopify.config.js';

function computeRefundTotal(order) {
  return (order.refunds || []).reduce((sum, r) => sum + parseFloat(r.amount || 0), 0);
}

function computeRevenue(order, refundTotal) {
  const includeTaxInRevenue = order.shop ? Boolean(order.shop.include_tax_in_revenue) : false;
  const totalPrice = parseFloat(order.total_price || 0);
  const subtotalPrice = order.subtotal_price != null ? parseFloat(order.subtotal_price) : null;
  const totalTax = order.total_tax != null ? parseFloat(order.total_tax) : null;
  const shippingCharged = parseFloat(order.total_shipping || 0) || 0;

  if (includeTaxInRevenue) {
    return Math.max(0, totalPrice - refundTotal);
  }
  if (subtotalPrice != null && totalTax != null) {
    return Math.max(0, (subtotalPrice + shippingCharged) - totalTax - refundTotal);
  }
  return Math.max(0, (totalTax != null ? totalPrice - totalTax : totalPrice) - refundTotal);
}

function getPlan(order) {
  return (order.shop && order.shop.shopify_plan)
    ? String(order.shop.shopify_plan).toLowerCase()
    : DEFAULT_PLAN;
}

function getUsesShopifyPayments(order) {
  return order.shop ? Boolean(order.shop.uses_shopify_payments) : true;
}

async function computePaymentFee(order, revenue) {
  const plan = getPlan(order);
  const gatewayRate = GATEWAY_RATE_BY_PLAN[plan] ?? GATEWAY_RATE_BY_PLAN.basic;
  let paymentFee = revenue * gatewayRate + PAYMENT_FEE_FIXED;
  if (order.shop && order.shop.shop_domain && order.shop.access_token) {
    try {
      const actualFee = await shopifyService.getOrderTransactionFeesTotal(order.shop, order.shopify_order_id);
      if (actualFee != null && actualFee >= 0) paymentFee = actualFee;
    } catch (err) {
      logger.debug('Order transaction fee fetch failed, using plan-based', {
        orderId: order.id,
        error: err.message
      });
    }
  }
  return paymentFee;
}

function computeShopifyFee(order, revenue) {
  const usesShopifyPayments = getUsesShopifyPayments(order);
  const shopifyFeeRate = usesShopifyPayments ? 0 : (SHOPIFY_FEE_RATE_BY_PLAN[getPlan(order)] ?? SHOPIFY_FEE_RATE_BY_PLAN.basic);
  return revenue * shopifyFeeRate;
}

/**
 * Compute COGS from product costs for an order.
 * @param {string} storeId - UUID
 * @param {string} orderId - UUID
 * @returns {Promise<number|null>} 0 when no line items or empty variant set; null when any line has missing variant or cost
 */
export async function getOrderCogs(storeId, orderId) {
  const lineItems = await OrderLineItem.findAll({
    where: { order_id: orderId }
  });
  if (!lineItems || lineItems.length === 0) return 0;

  const variantIds = [...new Set(lineItems.map(li => li.shopify_variant_id).filter(Boolean))];
  if (variantIds.length === 0) return null;

  const costs = await ProductCost.findAll({
    where: {
      store_id: storeId,
      shopify_variant_id: variantIds
    }
  });
  const costMap = new Map(costs.map(c => [c.shopify_variant_id, parseFloat(c.cost_per_unit)]));

  let cogsTotal = 0;
  for (const li of lineItems) {
    const vid = li.shopify_variant_id;
    if (!vid) return null;
    const costPerUnit = costMap.get(vid);
    if (costPerUnit == null) return null;
    const qty = parseInt(li.quantity, 10) || 0;
    cogsTotal += costPerUnit * qty;
  }
  return cogsTotal;
}

/**
 * Upsert order_costs for an order. Computes revenue, fees, profit.
 * @param {string} storeId - UUID
 * @param {string} orderId - UUID
 * @returns {Promise<object|null>} Order cost row or null if order not found
 */
export async function upsertOrderCosts(storeId, orderId) {
  const order = await Order.findByPk(orderId, {
    include: [
      { association: 'lineItems', required: false },
      { association: 'refunds', required: false },
      { association: 'shop', required: false }
    ]
  });
  if (!order) {
    logger.warn('upsertOrderCosts: order not found', { storeId, orderId });
    return null;
  }

  const refundAmount = computeRefundTotal(order);
  const revenue = computeRevenue(order, refundAmount);
  const shippingCost = 0;
  const paymentFee = await computePaymentFee(order, revenue);
  const shopifyFee = computeShopifyFee(order, revenue);
  const cogsTotal = await getOrderCogs(storeId, orderId);
  const hasCogs = cogsTotal != null;
  const profit = hasCogs ? revenue - cogsTotal - shippingCost - paymentFee - shopifyFee : null;
  const status = hasCogs ? 'complete' : 'missing_cost';

  const orderDate = orderCostDateFromOrderRow(order);
  const payload = {
    order_number: order.order_number ?? null,
    revenue,
    cogs_total: cogsTotal ?? null,
    shipping_cost: shippingCost,
    payment_fee: paymentFee,
    shopify_fee: shopifyFee,
    refund_amount: refundAmount,
    profit,
    status
  };
  if (orderDate != null) payload.order_date = orderDate;
  const row = await upsertOrderCost(storeId, order.shopify_order_id, payload);
  return row;
}

/**
 * Recalculate order costs for all orders containing a variant.
 * @param {string} storeId - UUID
 * @param {string} shopifyVariantId - Shopify variant ID
 */
export async function recalculateOrderCostsForVariant(storeId, shopifyVariantId) {
  const lineItems = await OrderLineItem.findAll({
    where: { shopify_variant_id: shopifyVariantId },
    attributes: ['order_id']
  });
  const orderIds = [...new Set(lineItems.map(li => li.order_id))];
  for (const orderId of orderIds) {
    const order = await Order.findOne({
      where: { id: orderId, store_id: storeId }
    });
    if (order) await upsertOrderCosts(storeId, orderId);
  }
}

/**
 * Recalculate order costs for recent orders. Respects MAX_RECALC_ORDERS.
 * @param {string|null} storeId - UUID or null for all stores
 * @param {number} days - Number of days to look back
 * @returns {Promise<{recalculated: number, errors: number}>}
 */
export async function recalculateOrderCostsRecent(storeId = null, days = DEFAULT_RECALC_DAYS) {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const where = { created_at: { [Op.gte]: cutoff } };
  if (storeId) where.store_id = storeId;

  const orders = await Order.findAll({
    where,
    attributes: ['id', 'store_id'],
    limit: MAX_RECALC_ORDERS
  });

  let recalculated = 0;
  let errors = 0;
  for (const order of orders) {
    try {
      await upsertOrderCosts(order.store_id, order.id);
      recalculated += 1;
    } catch (err) {
      logger.error('recalculateOrderCostsRecent: upsert failed', {
        orderId: order.id,
        storeId: order.store_id,
        error: err.message
      });
      errors += 1;
    }
  }
  logger.info('recalculateOrderCostsRecent completed', {
    storeId: storeId ?? 'all',
    days,
    recalculated,
    errors,
    total: orders.length
  });
  return { recalculated, errors };
}
