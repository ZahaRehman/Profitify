/**
 * Parse Shopify Admin API `created_at` (ISO 8601 with offset) to YYYY-MM-DD.
 * Uses the date portion from the string when present so it matches the merchant-facing order day.
 */
export function parseShopifyOrderDate(createdAt) {
  if (createdAt == null || createdAt === '') return null;
  const s = String(createdAt);
  const m = s.match(/^(\d{4}-\d{2}-\d{2})/);
  if (m) return m[1];
  const d = new Date(createdAt);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

/**
 * YYYY-MM-DD for order_costs from a persisted Order row (uses Shopify order date, not row insert time).
 */
export function orderCostDateFromOrderRow(order) {
  const v = order.shopify_order_date;
  if (v == null || v === '') return null;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const s = String(v);
  return s.length >= 10 ? s.slice(0, 10) : null;
}
