import * as productCostRepository from './product-cost.repository.js';
import { recalculateOrderCostsForVariant } from './order-profit.service.js';
import logger from '../../utils/logger.js';

export async function getProductCosts(storeId) {
  return await productCostRepository.findAllByStore(storeId);
}

export async function upsertProductCost(storeId, shopifyVariantId, costPerUnit) {
  const row = await productCostRepository.upsert(storeId, shopifyVariantId, costPerUnit);
  await recalculateOrderCostsForVariant(storeId, String(shopifyVariantId)).catch(err => {
    logger.error('recalculateOrderCostsForVariant failed', { storeId, shopifyVariantId, error: err.message });
  });
  return row;
}

/**
 * Bulk upsert product costs and recalculate order profit for each affected variant.
 * N = number of variants in payload; recalc runs once per variant.
 */
export async function bulkUpsertProductCosts(storeId, items) {
  const rows = await productCostRepository.bulkUpsert(storeId, items);
  for (const row of rows) {
    await recalculateOrderCostsForVariant(storeId, row.shopify_variant_id).catch(err => {
      logger.error('recalculateOrderCostsForVariant failed', {
        storeId,
        shopifyVariantId: row.shopify_variant_id,
        error: err.message
      });
    });
  }
  return rows;
}

export default { getProductCosts, upsertProductCost, bulkUpsertProductCosts };
