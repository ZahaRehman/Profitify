import OrderCost from '../models/order-cost-model.js';
import { Order, OrderLineItem } from '../models/index.js';
import { Op } from 'sequelize';

/** Dashboard / profit date axis: Shopify business date on row when set, else row insert date. */
const ORDER_BUSINESS_DATE_SQL = 'COALESCE(order_date, created_at::date)';

/**
 * Upsert order_costs row by store_id + shopify_order_id.
 * @param {string} storeId - UUID
 * @param {string} shopifyOrderId
 * @param {object} fields - revenue, cogs_total, shipping_cost, file_digitization_cost, payment_fee, shopify_fee, refund_amount, profit, status, order_number, order_date
 */
export async function upsertOrderCost(storeId, shopifyOrderId, fields) {
  const [row, created] = await OrderCost.findOrCreate({
    where: {
      store_id: storeId,
      shopify_order_id: String(shopifyOrderId)
    },
    defaults: {
      store_id: storeId,
      shopify_order_id: String(shopifyOrderId),
      order_number: fields.order_number ?? null,
      order_date: fields.order_date ?? null,
      revenue: fields.revenue ?? null,
      cogs_total: fields.cogs_total ?? null,
      shipping_cost: fields.shipping_cost ?? 0,
      file_digitization_cost: fields.file_digitization_cost ?? 0,
      payment_fee: fields.payment_fee ?? null,
      shopify_fee: fields.shopify_fee ?? 0,
      refund_amount: fields.refund_amount ?? 0,
      profit: fields.profit ?? null,
      status: fields.status ?? 'missing_cost',
      cogs_source: fields.cogs_source ?? null,
      shipping_cost_source: fields.shipping_cost_source ?? null,
      pod_order_id: fields.pod_order_id ?? null
    }
  });
  if (!created) {
    row.order_number = fields.order_number ?? row.order_number;
    if (fields.order_date !== undefined) row.order_date = fields.order_date;
    row.revenue = fields.revenue ?? row.revenue;
    row.payment_fee = fields.payment_fee ?? row.payment_fee;
    if (fields.shopify_fee !== undefined) row.shopify_fee = fields.shopify_fee;
    row.refund_amount = fields.refund_amount !== undefined ? fields.refund_amount : row.refund_amount;

    const hasPODData = Boolean(row.cogs_source);
    if (hasPODData) {
      // Preserve POD-synced cost data (Printify, etc.). Only update revenue/fees and recalc profit.
      const revenue = parseFloat(row.revenue) || 0;
      const cogsTotal = parseFloat(row.cogs_total) || 0;
      const shippingCost = parseFloat(row.shipping_cost) || 0;
      const digitizationCost = parseFloat(row.file_digitization_cost) || 0;
      const paymentFee = parseFloat(row.payment_fee) || 0;
      const shopifyFee = parseFloat(row.shopify_fee) || 0;
      row.profit = revenue - cogsTotal - shippingCost - digitizationCost - paymentFee - shopifyFee;
      row.status = 'complete';
      if (fields.file_digitization_cost !== undefined) row.file_digitization_cost = fields.file_digitization_cost;
    } else {
      row.cogs_total = fields.cogs_total !== undefined ? fields.cogs_total : row.cogs_total;
      row.shipping_cost = fields.shipping_cost !== undefined ? fields.shipping_cost : row.shipping_cost;
      if (fields.file_digitization_cost !== undefined) row.file_digitization_cost = fields.file_digitization_cost;
      row.profit = fields.profit !== undefined ? fields.profit : row.profit;
      row.status = fields.status ?? row.status;
      if (fields.cogs_source !== undefined) row.cogs_source = fields.cogs_source;
      if (fields.shipping_cost_source !== undefined) row.shipping_cost_source = fields.shipping_cost_source;
      if (fields.pod_order_id !== undefined) row.pod_order_id = fields.pod_order_id;
    }
    await row.save();
  }
  return row;
}

/**
 * Find order_costs row by store_id and shopify_order_id.
 */
export async function findOrderCost(storeId, shopifyOrderId) {
  return await OrderCost.findOne({
    where: {
      store_id: storeId,
      shopify_order_id: String(shopifyOrderId)
    }
  });
}

/**
 * Find order_costs row by store_id and order_number.
 * Printful often uses order number (#1047) as external_id, not Shopify order ID.
 */
export async function findOrderCostByOrderNumber(storeId, orderNumber) {
  if (orderNumber == null || String(orderNumber).trim() === '') return null;
  return await OrderCost.findOne({
    where: {
      store_id: storeId,
      order_number: String(orderNumber).trim()
    }
  });
}

/**
 * Update order_costs from POD data and recalculate profit.
 * @param {string} storeId - UUID
 * @param {string} shopifyOrderId
 * @param {object} podData - cogs_total, shipping_cost, file_digitization_cost, cogs_source, shipping_cost_source, pod_order_id
 */
export async function updateOrderCostFromPOD(storeId, shopifyOrderId, podData) {
  const row = await findOrderCost(storeId, shopifyOrderId);
  if (!row) return null;

  const revenue = parseFloat(row.revenue) || 0;
  const cogsTotal = parseFloat(podData.cogs_total) || 0;
  const shippingCost = parseFloat(podData.shipping_cost) || 0;
  const digitizationCost = parseFloat(podData.file_digitization_cost) || 0;
  const paymentFee = parseFloat(row.payment_fee) || 0;
  const shopifyFee = parseFloat(row.shopify_fee) || 0;
  const profit = revenue - cogsTotal - shippingCost - digitizationCost - paymentFee - shopifyFee;

  row.cogs_total = cogsTotal;
  row.shipping_cost = shippingCost;
  row.file_digitization_cost = digitizationCost;
  row.cogs_source = podData.cogs_source ?? 'printify';
  row.shipping_cost_source = podData.shipping_cost_source ?? 'printify';
  row.pod_order_id = podData.pod_order_id ?? null;
  row.profit = profit;
  row.status = 'complete';
  await row.save();
  return row;
}

/**
 * Update order_costs from manually entered values and recalculate profit.
 * @param {string} storeId - UUID
 * @param {string} shopifyOrderId
 * @param {object} manualData - cogs_total, shipping_cost, pod_order_id
 */
export async function updateOrderCostFromManual(storeId, shopifyOrderId, manualData) {
  const row = await findOrderCost(storeId, shopifyOrderId);
  if (!row) return null;

  const revenue = parseFloat(row.revenue) || 0;
  const cogsTotal = parseFloat(manualData.cogs_total) || 0;
  const shippingCost = parseFloat(manualData.shipping_cost) || 0;
  const digitizationCost = parseFloat(row.file_digitization_cost) || 0;
  const paymentFee = parseFloat(row.payment_fee) || 0;
  const shopifyFee = parseFloat(row.shopify_fee) || 0;
  const profit = revenue - cogsTotal - shippingCost - digitizationCost - paymentFee - shopifyFee;

  row.cogs_total = cogsTotal;
  row.shipping_cost = shippingCost;
  row.cogs_source = 'manual';
  row.shipping_cost_source = 'manual';
  row.pod_order_id = manualData.pod_order_id ?? String(shopifyOrderId);
  row.profit = profit;
  row.status = 'complete';

  await row.save();
  return row;
}

/**
 * Date range on order business date (order_date) with fallback to created_at.
 * Only includes rows with status = 'complete' for main profit calculations.
 * Optionally filters by cogs_source when provided.
 */
function dateRangeWhere(storeId, start, end, source) {
  const where = { store_id: storeId, status: 'complete' };
  if (source) {
    where.cogs_source = source;
  }
  if (!start && !end) return where;
  const seq = OrderCost.sequelize;
  const dateExpr = seq.literal(ORDER_BUSINESS_DATE_SQL);
  if (start && end) {
    where[Op.and] = [seq.where(dateExpr, Op.between, [start, end])];
  } else if (start) {
    where[Op.and] = [seq.where(dateExpr, Op.gte, start)];
  } else {
    where[Op.and] = [seq.where(dateExpr, Op.lte, end)];
  }
  return where;
}

/**
 * Get aggregated summary for a store and date range.
 */
export async function getSummary(storeId, start, end, source) {
  let dateClause = '';
  const replacements = { storeId };
  if (start && end) {
    dateClause = ` AND ${ORDER_BUSINESS_DATE_SQL} BETWEEN :start AND :end`;
    replacements.start = start;
    replacements.end = end;
  } else if (start) {
    dateClause = ` AND ${ORDER_BUSINESS_DATE_SQL} >= :start`;
    replacements.start = start;
  } else if (end) {
    dateClause = ` AND ${ORDER_BUSINESS_DATE_SQL} <= :end`;
    replacements.end = end;
  }
  if (source) {
    dateClause += ' AND cogs_source = :source';
    replacements.source = source;
  }
  const [rows] = await OrderCost.sequelize.query(
    `SELECT SUM(revenue) AS revenue, SUM(cogs_total) AS cogs_total, SUM(payment_fee) AS payment_fee, SUM(shopify_fee) AS shopify_fee, SUM(shipping_cost) AS shipping_cost, SUM(COALESCE(file_digitization_cost, 0)) AS file_digitization_cost, SUM(refund_amount) AS refund_amount, SUM(profit) AS profit FROM order_costs WHERE store_id = :storeId AND status = 'complete'${dateClause}`,
    { replacements, type: OrderCost.sequelize.QueryTypes.SELECT }
  );
  const r = Array.isArray(rows) ? rows[0] : rows || {};
  const revenue = parseFloat(r.revenue) || 0;
  const cogsTotal = parseFloat(r.cogs_total) || 0;
  const paymentFee = parseFloat(r.payment_fee) || 0;
  const shopifyFee = parseFloat(r.shopify_fee) || 0;
  const shippingCost = parseFloat(r.shipping_cost) || 0;
  const fileDigitizationCost = parseFloat(r.file_digitization_cost) || 0;
  const profit = parseFloat(r.profit) || 0;
  const totalCosts = cogsTotal + paymentFee + shopifyFee + shippingCost + fileDigitizationCost;
  const profitMarginPct = revenue > 0 ? (profit / revenue) * 100 : null;
  return {
    revenue,
    totalCosts,
    productProfit: profit,
    profitMarginPct,
    costBreakdown: {
      cogs_total: cogsTotal,
      payment_fee: paymentFee,
      shopify_fee: shopifyFee,
      shipping_cost: shippingCost,
      file_digitization_cost: fileDigitizationCost
    }
  };
}

/**
 * Get daily aggregates for chart (date, revenue, productProfit).
 */
export async function getDaily(storeId, start, end, source) {
  const where = dateRangeWhere(storeId, start, end, source);
  const seq = OrderCost.sequelize;
  const dateExpr = seq.literal(ORDER_BUSINESS_DATE_SQL);
  const results = await OrderCost.findAll({
    where,
    attributes: [
      [dateExpr, 'date'],
      [seq.fn('SUM', seq.col('revenue')), 'revenue'],
      [seq.fn('SUM', seq.col('profit')), 'productProfit']
    ],
    group: [seq.literal(ORDER_BUSINESS_DATE_SQL)],
    order: [[seq.literal(ORDER_BUSINESS_DATE_SQL), 'ASC']],
    raw: true
  });
  return results.map(row => ({
    date: row.date,
    revenue: parseFloat(row.revenue) || 0,
    productProfit: parseFloat(row.productProfit) || 0
  }));
}

/**
 * Get paginated order costs for a store and date range.
 * Uses raw query when order_date column is missing (before migration).
 */
export async function getPaginated(storeId, { start, end, source, filter = 'all', page = 1, limit = 50, sort = 'created_at', order = 'DESC', variant_id = null }) {
  const offset = (Math.max(1, page) - 1) * limit;
  const variantId = variant_id != null && String(variant_id).trim() !== '' ? String(variant_id) : null;
  const validSort = ['created_at', 'order_date', 'revenue', 'profit', 'order_number'];
  const sortKey = validSort.includes(sort) ? sort : 'created_at';
  const orderDir = (order || '').toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
  const marginPct = (row) => {
    const r = parseFloat(row.revenue);
    const p = parseFloat(row.profit);
    return r > 0 && p != null ? (p / r) * 100 : null;
  };
  const mapRow = (row) => ({
    id: row.id,
    shopify_order_id: row.shopify_order_id,
    order_number: row.order_number,
    order_date: row.order_date || (row.created_at ? String(row.created_at).slice(0, 10) : null),
    revenue: parseFloat(row.revenue),
    cogs_total: parseFloat(row.cogs_total),
    payment_fee: parseFloat(row.payment_fee),
    shopify_fee: parseFloat(row.shopify_fee),
    shipping_cost: parseFloat(row.shipping_cost),
    file_digitization_cost: row.file_digitization_cost != null ? parseFloat(row.file_digitization_cost) : 0,
    refund_amount: parseFloat(row.refund_amount),
    profit: row.profit != null ? parseFloat(row.profit) : null,
    profit_margin_pct: marginPct(row),
    cogs_source: row.cogs_source,
    status: row.status,
    items_quantity: row.items_quantity != null ? parseInt(row.items_quantity, 10) : null,
    customer_first_name: row.customer_first_name ?? null,
    customer_last_name: row.customer_last_name ?? null
  });

  async function enrichRows(storeId, rows) {
    const ids = [...new Set((rows || []).map(r => String(r.shopify_order_id)).filter(Boolean))];
    if (ids.length === 0) return rows;

    // Pull customer name + sum(quantity) for all line items in each order.
    const orderAgg = await Order.findAll({
      where: { store_id: storeId, shopify_order_id: ids },
      attributes: [
        'shopify_order_id',
        'customer_first_name',
        'customer_last_name',
        [Order.sequelize.fn('COALESCE', Order.sequelize.fn('SUM', Order.sequelize.col('lineItems.quantity')), 0), 'items_quantity']
      ],
      include: [{ model: OrderLineItem, as: 'lineItems', attributes: [], required: false }],
      group: ['Order.shopify_order_id', 'Order.customer_first_name', 'Order.customer_last_name'],
      raw: true
    });
    const byShopifyId = new Map(orderAgg.map(o => [String(o.shopify_order_id), o]));
    return rows.map((r) => {
      const extra = byShopifyId.get(String(r.shopify_order_id));
      if (!extra) return r;
      return {
        ...r,
        items_quantity: extra.items_quantity != null ? parseInt(extra.items_quantity, 10) : 0,
        customer_first_name: extra.customer_first_name ?? null,
        customer_last_name: extra.customer_last_name ?? null
      };
    });
  }

  function buildWhere() {
    // Default behavior: only include complete rows (matches existing dashboard math).
    if (filter !== 'missing_costs') {
      const where = dateRangeWhere(storeId, start, end, source);
      if (filter === 'profitable') where.profit = { [Op.gte]: 0 };
      if (filter === 'losing') where.profit = { [Op.lt]: 0 };
      if (filter === 'refunded') where.refund_amount = { [Op.gt]: 0 };
      return where;
    }

    // Missing costs view: include non-complete OR missing cogs_source.
    // "Missing" is defined as any row that is not complete.
    const where = { store_id: storeId, status: { [Op.ne]: 'complete' } };
    if (source) where.cogs_source = source; // Optional narrowing for manual/debug views
    const seq = OrderCost.sequelize;
    if (start || end) {
      const dateExpr = seq.literal(ORDER_BUSINESS_DATE_SQL);
      const andConditions = [];
      if (start && end) andConditions.push(seq.where(dateExpr, Op.between, [start, end]));
      else if (start) andConditions.push(seq.where(dateExpr, Op.gte, start));
      else if (end) andConditions.push(seq.where(dateExpr, Op.lte, end));
      if (andConditions.length) where[Op.and] = andConditions;
    }
    return where;
  }

  try {
    const where = buildWhere();
    if (variantId) {
      // Filter order_costs rows to only those whose parent order contains this Shopify variant.
      // We do this via EXISTS because order_costs itself has no variant_id column.
      const seq = OrderCost.sequelize;
      const storeEscaped = seq.escape(storeId);
      const variantEscaped = seq.escape(variantId);
      const existsCondition = seq.literal(`EXISTS (
        SELECT 1
        FROM "orders" o
        INNER JOIN "order_line_items" li ON li.order_id = o.id
        WHERE o.store_id = ${storeEscaped}
          -- Sequelize aliases the base model in generated SQL (e.g. FROM "order_costs" AS "OrderCost").
          -- Correlate against the alias instead of the raw table name.
          AND o.shopify_order_id = "${OrderCost.name}"."shopify_order_id"
          AND li.shopify_variant_id = ${variantEscaped}
      )`);
      where[Op.and] = [...(where[Op.and] || []), existsCondition];
    }
    const { count, rows } = await OrderCost.findAndCountAll({
      where,
      limit,
      offset,
      order: [[sortKey, orderDir]],
      raw: true
    });
    return {
      total: count,
      page: Math.max(1, page),
      limit,
      data: await enrichRows(storeId, rows.map(mapRow))
    };
  } catch (err) {
    const missingOrderDate = err.name === 'SequelizeDatabaseError' && err.message && /order_date|column.*does not exist/i.test(err.message);
    if (!missingOrderDate) throw err;
  }

  const replacements = { storeId, limit, offset };
  let dateClause = '';
  if (start && end) {
    dateClause = ' AND DATE(created_at) BETWEEN :start AND :end';
    replacements.start = start;
    replacements.end = end;
  } else if (start) {
    dateClause = ' AND DATE(created_at) >= :start';
    replacements.start = start;
  } else if (end) {
    dateClause = ' AND DATE(created_at) <= :end';
    replacements.end = end;
  }
  if (source) {
    dateClause += ' AND cogs_source = :source';
    replacements.source = source;
  }
  let filterClause = '';
  let statusClause = " AND status = 'complete'";
  if (filter === 'missing_costs') {
    statusClause = '';
    filterClause = " AND status <> 'complete'";
  } else if (filter === 'profitable') {
    filterClause = ' AND profit >= 0';
  } else if (filter === 'losing') {
    filterClause = ' AND profit < 0';
  } else if (filter === 'refunded') {
    filterClause = ' AND refund_amount > 0';
  }
  let variantClause = '';
  if (variantId) {
    variantClause = ` AND EXISTS (
      SELECT 1
      FROM orders o
      INNER JOIN order_line_items li ON li.order_id = o.id
      WHERE o.store_id = :storeId
        AND o.shopify_order_id = order_costs.shopify_order_id
        AND li.shopify_variant_id = :variantId
    )`;
    replacements.variantId = variantId;
  }
  const sortCol = sortKey === 'order_date' ? 'created_at' : sortKey;
  const [rows, countResult] = await Promise.all([
    OrderCost.sequelize.query(
      `SELECT id, store_id, shopify_order_id, order_number, created_at, revenue, cogs_total, payment_fee, shopify_fee, shipping_cost, file_digitization_cost, refund_amount, profit, cogs_source, status FROM order_costs WHERE store_id = :storeId${statusClause}${dateClause}${filterClause}${variantClause} ORDER BY ${sortCol} ${orderDir} LIMIT :limit OFFSET :offset`,
      { replacements: { ...replacements, limit: Number(limit), offset: Number(offset) }, type: OrderCost.sequelize.QueryTypes.SELECT }
    ),
    OrderCost.sequelize.query(
      `SELECT COUNT(*)::int AS count FROM order_costs WHERE store_id = :storeId${statusClause}${dateClause}${filterClause}${variantClause}`,
      { replacements, type: OrderCost.sequelize.QueryTypes.SELECT }
    )
  ]);
  const total = Array.isArray(countResult) && countResult[0] ? countResult[0].count : 0;
  return {
    total,
    page: Math.max(1, page),
    limit,
    data: await enrichRows(storeId, (rows || []).map(row => mapRow({ ...row, order_date: null })))
  };
}

/**
 * Count orders with missing COGS (status = 'missing_cost' or cogs_source null).
 */
export async function getMissingCogsCount(storeId, start, end, source = null) {
  const where = { store_id: storeId, status: { [Op.ne]: 'complete' } };
  if (source) where.cogs_source = source;
  const seq = OrderCost.sequelize;
  if (start || end) {
    const dateExpr = seq.literal(ORDER_BUSINESS_DATE_SQL);
    const andConditions = [];
    if (start && end) {
      andConditions.push(seq.where(dateExpr, Op.between, [start, end]));
    } else if (start) {
      andConditions.push(seq.where(dateExpr, Op.gte, start));
    } else if (end) {
      andConditions.push(seq.where(dateExpr, Op.lte, end));
    }
    if (andConditions.length > 0) {
      where[Op.and] = andConditions;
    }
  }
  return await OrderCost.count({ where });
}

export default {
  upsertOrderCost,
  findOrderCost,
  findOrderCostByOrderNumber,
  updateOrderCostFromPOD,
  updateOrderCostFromManual,
  getSummary,
  getDaily,
  getPaginated,
  getMissingCogsCount
};
