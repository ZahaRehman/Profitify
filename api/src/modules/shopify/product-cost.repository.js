import ProductCost from '../../db/models/product-cost-model.js';

export async function findByStoreAndVariant(storeId, shopifyVariantId) {
  return await ProductCost.findOne({
    where: {
      store_id: storeId,
      shopify_variant_id: String(shopifyVariantId)
    }
  });
}

export async function findAllByStore(storeId) {
  return await ProductCost.findAll({
    where: { store_id: storeId },
    order: [['shopify_variant_id', 'ASC']]
  });
}

export async function upsert(storeId, shopifyVariantId, costPerUnit) {
  const [row, created] = await ProductCost.findOrCreate({
    where: {
      store_id: storeId,
      shopify_variant_id: String(shopifyVariantId)
    },
    defaults: {
      store_id: storeId,
      shopify_variant_id: String(shopifyVariantId),
      cost_per_unit: costPerUnit
    }
  });
  if (!created) {
    row.cost_per_unit = costPerUnit;
    await row.save();
  }
  return row;
}

export async function bulkUpsert(storeId, items) {
  const results = [];
  for (const { shopify_variant_id, cost_per_unit } of items) {
    if (shopify_variant_id == null) continue;
    const row = await upsert(storeId, shopify_variant_id, cost_per_unit);
    results.push(row);
  }
  return results;
}

export default { findByStoreAndVariant, findAllByStore, upsert, bulkUpsert };
