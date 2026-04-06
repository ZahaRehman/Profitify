import * as profitService from './profit.service.js';
import shopifyService from '../shopify/shopify.service.js';
import Shop from '../../db/models/shop-model.js';
import { backfillOrdersForShopSince } from '../shopify/order-sync.service.js';
import asyncHandler from '../../utils/async-handler.js';
import ApiError from '../../errors/api-error.js';
import logger from '../../utils/logger.js';

const VARIANT_BACKFILL_COOLDOWN_MS = 5 * 60 * 1000;
const lastVariantBackfillByShop = new Map();

function parseISODateOnly(val) {
  if (!val) return null;
  const s = String(val).trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
}

function csvEscape(val) {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

/**
 * Enrich by-product result.data with product_title, variant_title, display_label from Shopify.
 * Mutates result.data in place. Does not throw; logs and leaves names null on failure.
 */
async function enrichByProductWithNames(storeId, userId, result) {
  if (!result.data?.length || !userId) {
    if (result.data?.length) {
      for (const row of result.data) row.display_label = row.shopify_variant_id;
    }
    return;
  }
  try {
    const variantIds = [...new Set(result.data.map((r) => r.shopify_variant_id).filter(Boolean))];
    const namesList = await shopifyService.fetchVariantDisplayNames(storeId, userId, variantIds);
    const nameMap = new Map(namesList.map((n) => [n.shopify_variant_id, n]));

    for (const row of result.data) {
      const names = nameMap.get(row.shopify_variant_id);
      if (names) {
        row.product_title = names.product_title ?? null;
        row.variant_title = names.variant_title ?? null;
      }
      row.display_label =
        row.product_title && row.variant_title
          ? `${row.product_title} – ${row.variant_title}`
          : row.product_title || row.variant_title || row.shopify_variant_id;
    }
  } catch (err) {
    logger.warn({ err: err.message }, 'Variant display names enrichment failed');
    for (const row of result.data) row.display_label = row.shopify_variant_id;
  }
}

/**
 * GET /api/shopify/:shopId/profit/summary
 * Query: start, end (YYYY-MM-DD)
 */
export const getSummary = asyncHandler(async (req, res) => {
  const storeId = req.shop?.id || req.params.shopId;
  const { start, end, source } = req.query;
  const data = await profitService.getSummary(storeId, start || null, end || null, source || null);
  res.json({ success: true, data });
});

/**
 * GET /api/shopify/:shopId/profit/daily
 * Query: start, end
 */
export const getDaily = asyncHandler(async (req, res) => {
  const storeId = req.shop?.id || req.params.shopId;
  const { start, end, source } = req.query;
  const data = await profitService.getDaily(storeId, start || null, end || null, source || null);
  res.json({ success: true, data });
});

/**
 * GET /api/shopify/:shopId/profit/by-order
 * Query: page, limit, start, end, sort, order
 */
export const getByOrder = asyncHandler(async (req, res) => {
  const storeId = req.shop?.id || req.params.shopId;
  const { page, limit, start, end, sort, order, source, filter, variant_id } = req.query;

  // Option A: ensure local orders + line items exist for variant drilldowns.
  // Without this, variant-filtered queries can miss orders (and thus refunds) if webhooks/backfill didn't persist line items.
  if (variant_id) {
    const now = Date.now();
    const last = lastVariantBackfillByShop.get(storeId) || 0;
    if (now - last > VARIANT_BACKFILL_COOLDOWN_MS) {
      lastVariantBackfillByShop.set(storeId, now);
      const shop = await Shop.findByPk(storeId);
      const createdMin = parseISODateOnly(start) || null;
      if (shop?.shop_domain && shop?.access_token && createdMin) {
        // Fire-and-forget, but await completion so the subsequent query sees line items.
        await backfillOrdersForShopSince(storeId, shop.shop_domain, shop.access_token, createdMin);
      }
    }
  }

  const data = await profitService.getByOrder(storeId, {
    page: page ? parseInt(page, 10) : 1,
    limit: limit ? parseInt(limit, 10) : 50,
    start: start || null,
    end: end || null,
    sort: sort || 'created_at',
    order: order || 'DESC',
    source: source || null,
    filter: filter || 'all',
    variant_id: variant_id || null
  });
  res.json({ success: true, data });
});

/**
 * GET /api/shopify/:shopId/profit/by-product
 * Query: start, end, sort, order, limit (e.g. 10 for top 10)
 * Enriches rows with product_title, variant_title from Shopify when available.
 */
export const getByProduct = asyncHandler(async (req, res) => {
  const storeId = req.shop?.id || req.params.shopId;
  const userId = req.user?.id;
  const { start, end, sort, order, limit, source } = req.query;
  const result = await profitService.getByProduct(storeId, start || null, end || null, {
    sort: sort || 'profit',
    order: order || 'DESC',
    limit: limit ? parseInt(limit, 10) : undefined,
    source: source || null
  });

  await enrichByProductWithNames(storeId, userId, result);
  res.json({ success: true, data: result });
});

/**
 * GET /api/shopify/:shopId/orders/:shopifyOrderId/profit
 */
export const getSingleOrderProfit = asyncHandler(async (req, res) => {
  const storeId = req.shop?.id || req.params.shopId;
  const { shopifyOrderId } = req.params;
  const data = await profitService.getSingleOrderProfit(storeId, shopifyOrderId);
  if (!data) throw new ApiError(404, 'Order not found');
  res.json({ success: true, data });
});

/**
 * GET /api/shopify/:shopId/export/orders.csv?start=&end=
 */
export const exportOrdersCsv = asyncHandler(async (req, res) => {
  const storeId = req.shop?.id || req.params.shopId;
  const { start, end, source, filter, variant_id } = req.query;
  const data = await profitService.getByOrder(storeId, {
    start: start || null,
    end: end || null,
    source: source || null,
    filter: filter || 'all',
    variant_id: variant_id || null,
    page: 1,
    limit: 10000
  });
  const rows = data.data || [];
  const headers = ['order_number', 'order_date', 'revenue', 'cogs_total', 'payment_fee', 'shopify_fee', 'shipping_cost', 'file_digitization_cost', 'refund_amount', 'profit', 'profit_margin_pct', 'cogs_source'];
  const csv = [headers.join(',')].concat(
    rows.map((r) => headers.map((h) => csvEscape(r[h])).join(','))
  ).join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="orders-profit.csv"');
  res.send(csv);
});

/**
 * GET /api/shopify/:shopId/export/products.csv?start=&end=
 */
export const exportProductsCsv = asyncHandler(async (req, res) => {
  const storeId = req.shop?.id || req.params.shopId;
  const userId = req.user?.id;
  const { start, end, source } = req.query;
  const result = await profitService.getByProduct(storeId, start || null, end || null, { source: source || null });
  await enrichByProductWithNames(storeId, userId, result);
  const rows = result.data || [];
  const headers = ['shopify_variant_id', 'product_title', 'variant_title', 'units_sold', 'revenue', 'cogs_total', 'fees', 'shipping', 'profit', 'profit_margin_pct', 'profit_per_unit', 'cogs_source'];
  const csv = [headers.join(',')].concat(
    rows.map((r) => headers.map((h) => csvEscape(r[h])).join(','))
  ).join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="products-profit.csv"');
  res.send(csv);
});
