import orderCostRepo from '../../db/repositories/order-cost.repository.js';
import { Order, OrderLineItem, OrderCost, ProductCost } from '../../db/models/index.js';
import { Op } from 'sequelize';

/**
 * GET summary: revenue, totalCosts, productProfit, profitMarginPct, costBreakdown, missingCogsCount.
 * Optional source filters by cogs_source (e.g. 'printful' or 'printify').
 */
export async function getSummary(storeId, start, end, source) {
  const [summary, missingCogsCount] = await Promise.all([
    orderCostRepo.getSummary(storeId, start, end, source || null),
    orderCostRepo.getMissingCogsCount(storeId, start, end, source || null)
  ]);
  return { ...summary, missingCogsCount };
}

/**
 * GET daily: array of { date, revenue, productProfit } for charts.
 * Optional source filters by cogs_source.
 */
export async function getDaily(storeId, start, end, source) {
  return orderCostRepo.getDaily(storeId, start, end, source || null);
}

/**
 * GET by-order: paginated order_costs with margin_pct.
 * Optional options.source filters by cogs_source.
 */
export async function getByOrder(storeId, options) {
  return orderCostRepo.getPaginated(storeId, options);
}

/**
 * GET single order profit: order_costs row + line items with per-line revenue and COGS (waterfall).
 */
export async function getSingleOrderProfit(storeId, shopifyOrderId) {
  const orderCost = await orderCostRepo.findOrderCost(storeId, shopifyOrderId);
  if (!orderCost) return null;
  const order = await Order.findOne({
    where: { store_id: storeId, shopify_order_id: String(shopifyOrderId) },
    include: [{ association: 'lineItems', required: false }]
  });
  if (!order) return { orderCost: orderCost.toJSON(), lineItems: [] };
  const lineItems = order.lineItems || [];
  const variantIds = [...new Set(lineItems.map(li => li.shopify_variant_id).filter(Boolean))];
  const productCosts = variantIds.length
    ? await ProductCost.findAll({ where: { store_id: storeId, shopify_variant_id: variantIds } })
    : [];
  const costMap = new Map(productCosts.map(pc => [pc.shopify_variant_id, parseFloat(pc.cost_per_unit)]));
  const orderRevenue = parseFloat(orderCost.revenue) || 0;
  const lineItemBreakdown = lineItems.map(li => {
    const qty = parseInt(li.quantity, 10) || 0;
    const price = parseFloat(li.price) || 0;
    const lineRevenue = price * qty;
    const costPerUnit = costMap.get(li.shopify_variant_id);
    const cogs = costPerUnit != null ? costPerUnit * qty : null;
    return {
      shopify_line_item_id: li.shopify_line_item_id,
      shopify_variant_id: li.shopify_variant_id,
      quantity: qty,
      price,
      line_revenue: lineRevenue,
      cogs_per_unit: costPerUnit,
      cogs_total: cogs
    };
  });
  const revenueFromLines = lineItemBreakdown.reduce((s, l) => s + l.line_revenue, 0);
  const shippingCharged = orderRevenue - revenueFromLines;
  const oc = orderCost.toJSON();
  oc.profit_margin_pct = oc.revenue > 0 && oc.profit != null ? (parseFloat(oc.profit) / parseFloat(oc.revenue)) * 100 : null;
  return {
    orderCost: oc,
    lineItems: lineItemBreakdown,
    shipping_charged_to_customer: shippingCharged
  };
}

/**
 * GET by-product: aggregate by variant from order line items + order_costs (with fee/shipping allocation).
 * Optional source filters by cogs_source.
 */
export async function getByProduct(storeId, start, end, { sort = 'profit', order = 'DESC', limit, source } = {}) {
  const where = { store_id: storeId, status: 'complete' };
  if (source) {
    where.cogs_source = source;
  }
  if (start || end) {
    const seq = OrderCost.sequelize;
    const dateExpr = seq.literal('COALESCE(order_date, created_at::date)');
    where[Op.and] = [];
    if (start && end) where[Op.and].push(seq.where(dateExpr, Op.between, [start, end]));
    else if (start) where[Op.and].push(seq.where(dateExpr, Op.gte, start));
    else if (end) where[Op.and].push(seq.where(dateExpr, Op.lte, end));
  }
  const orderCosts = await OrderCost.findAll({
    where,
    attributes: ['id', 'shopify_order_id', 'revenue', 'cogs_total', 'payment_fee', 'shopify_fee', 'shipping_cost', 'file_digitization_cost', 'cogs_source'],
    raw: true
  });
  if (orderCosts.length === 0) return { data: [], total: 0 };
  const orderCostByShopifyId = {};
  for (const oc of orderCosts) {
    orderCostByShopifyId[oc.shopify_order_id] = oc;
  }
  const orders = await Order.findAll({
    where: { store_id: storeId, shopify_order_id: Object.keys(orderCostByShopifyId) },
    attributes: ['id', 'shopify_order_id'],
    raw: true
  });
  const orderIds = orders.map(o => o.id);
  const lineItems = await OrderLineItem.findAll({
    where: { order_id: orderIds },
    attributes: ['order_id', 'shopify_variant_id', 'quantity', 'price'],
    raw: true
  });

  // Per-order sum of line subtotals (product-side total). Used to allocate order_costs by product share.
  const orderLineSubtotalMap = new Map();
  for (const li of lineItems) {
    const qty = parseInt(li.quantity, 10) || 0;
    const price = parseFloat(li.price) || 0;
    const lineSubtotal = price * qty;
    const oid = li.order_id;
    orderLineSubtotalMap.set(oid, (orderLineSubtotalMap.get(oid) || 0) + lineSubtotal);
  }

  const variantAgg = new Map();
  for (const li of lineItems) {
    const order = orders.find(o => o.id === li.order_id);
    if (!order) continue;
    const oc = orderCostByShopifyId[order.shopify_order_id];
    if (!oc) continue;
    const vid = li.shopify_variant_id || 'unknown';
    const qty = parseInt(li.quantity, 10) || 0;
    const price = parseFloat(li.price) || 0;
    const lineSubtotal = price * qty;
    const orderLineSubtotal = orderLineSubtotalMap.get(order.id) || 0;
    const share = orderLineSubtotal > 0 ? lineSubtotal / orderLineSubtotal : 0;

    const ocRevenue = parseFloat(oc.revenue) || 0;
    const ocCogs = parseFloat(oc.cogs_total) || 0;
    const ocShipping = parseFloat(oc.shipping_cost) || 0;
    const ocDigitization = parseFloat(oc.file_digitization_cost) || 0;
    const ocFees = (parseFloat(oc.payment_fee) || 0) + (parseFloat(oc.shopify_fee) || 0);

    const allocatedRevenue = share * ocRevenue;
    const allocatedCogs = share * ocCogs;
    const allocatedShipping = share * ocShipping;
    const allocatedDigitization = share * ocDigitization;
    const allocatedFees = share * ocFees;

    if (!variantAgg.has(vid)) {
      variantAgg.set(vid, {
        shopify_variant_id: vid,
        units_sold: 0,
        revenue: 0,
        fees: 0,
        cogs_allocated: 0,
        shipping_allocated: 0,
        digitization_allocated: 0,
        cogs_source_from_order: null
      });
    }
    const agg = variantAgg.get(vid);
    agg.units_sold += qty;
    agg.revenue += allocatedRevenue;
    agg.fees += allocatedFees;
    agg.cogs_allocated += allocatedCogs;
    agg.shipping_allocated += allocatedShipping;
    agg.digitization_allocated += allocatedDigitization;
    if (oc.cogs_source && !agg.cogs_source_from_order) agg.cogs_source_from_order = oc.cogs_source;
  }
  const variantIds = [...variantAgg.keys()].filter(k => k !== 'unknown');
  const productCosts = variantIds.length
    ? await ProductCost.findAll({ where: { store_id: storeId, shopify_variant_id: variantIds } })
    : [];
  const costMap = new Map(productCosts.map(pc => [pc.shopify_variant_id, parseFloat(pc.cost_per_unit)]));
  const result = [];
  for (const [vid, agg] of variantAgg) {
    const hasProductCost = costMap.has(vid);
    const cogsTotal = hasProductCost
      ? costMap.get(vid) * agg.units_sold
      : (agg.cogs_allocated > 0 ? agg.cogs_allocated : null);
    const shippingTotal = agg.shipping_allocated > 0 ? agg.shipping_allocated : 0;
    const digitizationTotal = agg.digitization_allocated > 0 ? agg.digitization_allocated : 0;
    const totalCosts = (cogsTotal != null ? cogsTotal : 0) + agg.fees + shippingTotal + digitizationTotal;
    const profit = cogsTotal != null ? agg.revenue - totalCosts : null;
    const marginPct = agg.revenue > 0 && profit != null ? (profit / agg.revenue) * 100 : null;
    const profitPerUnit = agg.units_sold > 0 && profit != null ? profit / agg.units_sold : null;
    const cogsSource = hasProductCost ? 'manual' : (agg.cogs_source_from_order || null);
    result.push({
      shopify_variant_id: vid,
      product_title: null,
      variant_title: null,
      units_sold: agg.units_sold,
      revenue: Math.round(agg.revenue * 100) / 100,
      cogs_total: cogsTotal != null ? Math.round(cogsTotal * 100) / 100 : null,
      fees: Math.round(agg.fees * 100) / 100,
      shipping: Math.round(shippingTotal * 100) / 100,
      profit: profit != null ? Math.round(profit * 100) / 100 : null,
      profit_margin_pct: marginPct != null ? Math.round(marginPct * 100) / 100 : null,
      profit_per_unit: profitPerUnit != null ? Math.round(profitPerUnit * 100) / 100 : null,
      cogs_source: cogsSource
    });
  }
  const validSort = ['profit', 'revenue', 'units_sold', 'profit_margin_pct', 'revenue'];
  const sortKey = validSort.includes(sort) ? sort : 'profit';
  const dir = (order || '').toUpperCase() === 'ASC' ? 1 : -1;
  result.sort((a, b) => {
    const av = a[sortKey] ?? (sortKey === 'profit' ? -Infinity : 0);
    const bv = b[sortKey] ?? (sortKey === 'profit' ? -Infinity : 0);
    return (av < bv ? 1 : av > bv ? -1 : 0) * dir;
  });
  const data = limit ? result.slice(0, limit) : result;
  return { data, total: result.length };
}
