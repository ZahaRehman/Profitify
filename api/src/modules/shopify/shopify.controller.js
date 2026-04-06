import shopifyService from './shopify.service.js';
import { backfillOrdersForShop } from './order-sync.service.js';
import { subscribeWebhooksGraphQL } from './subscribe-webhooks-graphql.js';
import productCostService from './product-cost.service.js';
import asyncHandler from '../../utils/async-handler.js';
import logger from '../../utils/logger.js';
import Shop from '../../db/models/shop-model.js';
import orderCostRepo from '../../db/repositories/order-cost.repository.js';
import { recalculateOrderCostsRecent } from './order-profit.service.js';
import { VALID_PLANS, SETTINGS_RECALC_DAYS } from './shopify.config.js';

/**
 * Initiates Shopify OAuth flow
 * GET /api/shopify/auth?shop=store.myshopify.com
 */
export const initiateAuth = asyncHandler(async (req, res) => {
  const { shop } = req.query;
  const userId = req.user.id;

  if (!shop) {
    return res.status(400).json({
      success: false,
      message: 'Shop parameter is required'
    });
  }

  const { authUrl } = await shopifyService.generateAuthUrl(shop, userId);

  logger.info(`OAuth initiated for user ${userId} and shop ${shop}`);

  res.json({
    success: true,
    data: { authUrl }
  });
});

export const handleCallback = asyncHandler(async (req, res) => {
  const { shop, code, userId } = await shopifyService.verifyCallback(req.query);

  const { accessToken, scopes } = await shopifyService.exchangeToken(shop, code);

  const shopRecord = await shopifyService.storeShopConnection(userId, shop, accessToken, scopes);

  logger.info(`OAuth completed for user ${userId} and shop ${shop}`);

  // Subscribe order/refund webhooks (await so they are registered before redirect)
  subscribeWebhooksGraphQL(shopRecord.shop_domain, shopRecord.access_token).catch(err => {
    logger.error('Webhook subscription error', { shopId: shopRecord.id, error: err.message });
  });

  // Backfill orders (non-blocking)
  setImmediate(() => {
    backfillOrdersForShop(shopRecord.id, shopRecord.shop_domain, shopRecord.access_token).catch(err => {
      logger.error('Order backfill error', { shopId: shopRecord.id, error: err.message });
    });
  });

  // Note: GDPR compliance webhooks (customers/data_request, customers/redact, shop/redact)
  // cannot be subscribed via Admin API (REST or GraphQL). They must be configured
  // at the app level in Shopify Partner Dashboard → Apps → Crowvex → Configuration.
  // The webhook endpoints are already implemented and ready at:
  // - /api/webhooks/customers-data-request
  // - /api/webhooks/customers-redact
  // - /api/webhooks/shop-redact

  const redirectUrl = `${process.env.SHOPIFY_POST_AUTH_REDIRECT}`
  res.redirect(redirectUrl);
});

/**
 * GET /api/shopify/shops
 */
export const listShops = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const shops = await shopifyService.getShopsByUserId(userId);

  res.json({
    success: true,
    data: { shops }
  });
});

/**
 * DELETE /api/shopify/shops/:shopId
 */
export const disconnectShop = asyncHandler(async (req, res) => {
  const { shopId } = req.params;
  const userId = req.user.id;

  await shopifyService.disconnectShop(shopId, userId);

  logger.info(`Shop ${shopId} disconnected by user ${userId}`);

  res.json({
    success: true,
    message: 'Shop disconnected successfully'
  });
});

/**
 * GET /api/shopify/:shopId/orders
 */
export const getOrders = asyncHandler(async (req, res) => {
  const { shopId } = req.params;
  const userId = req.user.id;
  const { limit, status } = req.query;

  const orders = await shopifyService.fetchOrders(shopId, userId, {
    limit: limit ? parseInt(limit) : 50,
    status: status || 'any'
  });

  res.json({
    success: true,
    data: { orders }
  });
});

/**
 * GET /api/shopify/:shopId/orders/:shopifyOrderId/details
 */
export const getOrderDetails = asyncHandler(async (req, res) => {
  const { shopId, shopifyOrderId } = req.params;
  const userId = req.user.id;
  const data = await shopifyService.fetchOrderDetails(shopId, userId, shopifyOrderId);
  res.json({
    success: true,
    data
  });
});

/**
 * GET /api/shopify/:shopId/products
 */
export const getProducts = asyncHandler(async (req, res) => {
  const { shopId } = req.params;
  const userId = req.user.id;
  const { limit } = req.query;

  const products = await shopifyService.fetchProducts(shopId, userId, {
    limit: limit ? parseInt(limit) : 50
  });

  res.json({
    success: true,
    data: { products }
  });
});

/**
 * GET /api/shopify/:shopId/customers
 */
export const getCustomers = asyncHandler(async (req, res) => {
  const { shopId } = req.params;
  const userId = req.user.id;
  const { limit } = req.query;

  const customers = await shopifyService.fetchCustomers(shopId, userId, {
    limit: limit ? parseInt(limit) : 50
  });

  res.json({
    success: true,
    data: { customers }
  });
});

/**
 * POST /api/shopify/:shopId/product-weights
 * Fetch product weights for given variant IDs
 */
export const getProductWeights = asyncHandler(async (req, res) => {
  const { shopId } = req.params;
  const userId = req.user.id;
  const { variant_ids } = req.body;

  if (!variant_ids || !Array.isArray(variant_ids) || variant_ids.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'variant_ids array is required'
    });
  }

  const weights = await shopifyService.fetchProductWeights(shopId, userId, variant_ids);

  res.json({
    success: true,
    data: { weights }
  });
});

/**
 * GET /api/shopify/:shopId/product-costs
 * List product costs (COGS) for the store.
 */
export const getProductCosts = asyncHandler(async (req, res) => {
  const { shopId } = req.params;
  const costs = await productCostService.getProductCosts(shopId);
  res.json({
    success: true,
    data: { product_costs: costs }
  });
});

/**
 * PUT /api/shopify/:shopId/product-costs
 * Bulk upsert product costs. Body: { costs: [{ shopify_variant_id, cost_per_unit }] }
 * Recalculates order profit for affected orders.
 */
export const putProductCosts = asyncHandler(async (req, res) => {
  const { shopId } = req.params;
  const { costs } = req.body;
  if (!Array.isArray(costs)) {
    return res.status(400).json({
      success: false,
      message: 'costs array is required'
    });
  }
  const items = costs.map(c => ({
    shopify_variant_id: c.shopify_variant_id,
    cost_per_unit: parseFloat(c.cost_per_unit)
  })).filter(c => c.shopify_variant_id != null && !Number.isNaN(c.cost_per_unit));
  const rows = await productCostService.bulkUpsertProductCosts(shopId, items);
  res.json({
    success: true,
    data: { product_costs: rows }
  });
});

/**
 * GET /api/shopify/:shopId/settings
 * Returns the fee/plan settings for a shop.
 */
export const getShopSettings = asyncHandler(async (req, res) => {
  const { shopId } = req.params;
  const shop = await Shop.findByPk(shopId);
  if (!shop) return res.status(404).json({ success: false, message: 'Shop not found' });
  res.json({
    success: true,
    data: {
      shopify_plan: shop.shopify_plan ?? 'basic',
      uses_shopify_payments: shop.uses_shopify_payments ?? true,
      include_tax_in_revenue: shop.include_tax_in_revenue ?? false
    }
  });
});

/**
 * PUT /api/shopify/:shopId/settings
 * Body: { shopify_plan?, uses_shopify_payments?, include_tax_in_revenue? }
 * Updates fee settings and triggers a recalculation of recent orders.
 */
export const updateShopSettings = asyncHandler(async (req, res) => {
  const { shopId } = req.params;
  const { shopify_plan, uses_shopify_payments, include_tax_in_revenue } = req.body;

  const shop = await Shop.findByPk(shopId);
  if (!shop) return res.status(404).json({ success: false, message: 'Shop not found' });

  if (shopify_plan !== undefined) {
    if (!VALID_PLANS.includes(shopify_plan)) {
      return res.status(400).json({ success: false, message: `shopify_plan must be one of: ${VALID_PLANS.join(', ')}` });
    }
    shop.shopify_plan = shopify_plan;
  }
  if (uses_shopify_payments !== undefined) {
    shop.uses_shopify_payments = Boolean(uses_shopify_payments);
  }
  if (include_tax_in_revenue !== undefined) {
    shop.include_tax_in_revenue = Boolean(include_tax_in_revenue);
  }

  await shop.save();

  // Recalculate recent orders non-blocking so the response is fast
  setImmediate(() => {
    recalculateOrderCostsRecent(shopId, SETTINGS_RECALC_DAYS).catch(err => {
      logger.error('Settings recalculate error', { shopId, error: err.message });
    });
  });

  logger.info('Shop settings updated', { shopId, shopify_plan: shop.shopify_plan, uses_shopify_payments: shop.uses_shopify_payments });

  res.json({
    success: true,
    data: {
      shopify_plan: shop.shopify_plan,
      uses_shopify_payments: shop.uses_shopify_payments,
      include_tax_in_revenue: shop.include_tax_in_revenue
    }
  });
});

function parseFiniteNumber(value) {
  const n = typeof value === 'string' ? Number(value.trim()) : Number(value);
  return Number.isFinite(n) ? n : null;
}

/**
 * PUT /api/shopify/:shopId/order-costs/missing/:shopifyOrderId
 * Manual save for a single order_costs row.
 */
export const updateMissingOrderCost = asyncHandler(async (req, res) => {
  const { shopId, shopifyOrderId } = req.params;
  const { cogs_total, shipping_cost } = req.body ?? {};

  if (cogs_total === undefined || shipping_cost === undefined) {
    return res.status(400).json({
      success: false,
      message: 'Both `cogs_total` and `shipping_cost` are required'
    });
  }

  const cogsTotal = parseFiniteNumber(cogs_total);
  const shippingCost = parseFiniteNumber(shipping_cost);

  if (cogsTotal == null || shippingCost == null) {
    return res.status(400).json({
      success: false,
      message: '`cogs_total` and `shipping_cost` must be valid numbers'
    });
  }

  const existing = await orderCostRepo.findOrderCost(shopId, shopifyOrderId);
  if (!existing) {
    return res.status(404).json({
      success: false,
      message: 'Order cost row not found'
    });
  }

  if (existing.status === 'complete') {
    return res.status(409).json({
      success: false,
      message: 'This order already has complete cost data'
    });
  }

  const updated = await orderCostRepo.updateOrderCostFromManual(shopId, shopifyOrderId, {
    cogs_total: cogsTotal,
    shipping_cost: shippingCost,
    pod_order_id: String(shopifyOrderId)
  });

  return res.json({
    success: true,
    data: { order_cost: updated }
  });
});

/**
 * POST /api/shopify/:shopId/order-costs/missing/bulk
 * Manual bulk save for missing rows.
 *
 * Body: { updates: [{ shopify_order_id, cogs_total, shipping_cost }] }
 */
export const bulkUpdateMissingOrderCosts = asyncHandler(async (req, res) => {
  const { shopId } = req.params;
  const { updates } = req.body ?? {};

  if (!Array.isArray(updates) || updates.length === 0) {
    return res.status(400).json({
      success: false,
      message: '`updates` must be a non-empty array'
    });
  }

  const result = {
    total: updates.length,
    updated: 0,
    skipped: 0,
    errors: []
  };

  for (const item of updates) {
    const shopifyOrderId = item?.shopify_order_id ?? item?.shopifyOrderId;
    if (!shopifyOrderId) {
      result.errors.push({ shopify_order_id: null, message: 'Missing shopify_order_id' });
      continue;
    }

    const cogsTotal = parseFiniteNumber(item?.cogs_total);
    const shippingCost = parseFiniteNumber(item?.shipping_cost);
    if (cogsTotal == null || shippingCost == null) {
      result.errors.push({ shopify_order_id: shopifyOrderId, message: 'Invalid cogs_total/shipping_cost' });
      continue;
    }

    const existing = await orderCostRepo.findOrderCost(shopId, shopifyOrderId);
    if (!existing) {
      result.errors.push({ shopify_order_id: shopifyOrderId, message: 'Order cost row not found' });
      continue;
    }

    if (existing.status === 'complete') {
      result.skipped += 1;
      continue;
    }

    const updated = await orderCostRepo.updateOrderCostFromManual(shopId, shopifyOrderId, {
      cogs_total: cogsTotal,
      shipping_cost: shippingCost,
      pod_order_id: String(shopifyOrderId)
    });
    if (updated) result.updated += 1;
  }

  return res.json({
    success: true,
    data: result
  });
});
