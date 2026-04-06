import User from '../../db/models/user-model.js';
import Shop from '../../db/models/shop-model.js';
import Subscription from '../../db/models/subscription-model.js';
import sequelize from '../../db/index.js';
import { QueryTypes, Op } from 'sequelize';
import stripe, { STRIPE_PRICE_ID } from '../../config/stripe-config.js';
import logger from '../../utils/logger.js';

const STRIPE_PRICE_TTL_MS = 5 * 60 * 1000;
let stripeUnitUsdCache = { value: null, at: 0 };

/**
 * Cached Stripe price unit (USD per billing period). One call per ~5 min.
 */
async function getCachedStripeUnitAmountUsd() {
  const now = Date.now();
  if (stripeUnitUsdCache.value != null && now - stripeUnitUsdCache.at < STRIPE_PRICE_TTL_MS) {
    return stripeUnitUsdCache.value;
  }
  try {
    const price = await stripe.prices.retrieve(STRIPE_PRICE_ID);
    const usd = price.unit_amount != null ? price.unit_amount / 100 : null;
    stripeUnitUsdCache = { value: usd, at: now };
    return usd;
  } catch (err) {
    logger.error({ err }, 'admin: failed to retrieve Stripe price for MRR');
    return null;
  }
}

class AdminRepository {
  /**
   * Dashboard cards: merchants, paying subscriptions, MRR, profit sum, sync-error merchant count.
   * Paying subs = Stripe subscription status active or trialing (MRR basis).
   */
  async getStats() {
    const totalMerchants = await User.count({ where: { role: 'merchant' } });

    const payingSubs = await Subscription.count({
      where: { status: { [Op.in]: ['active', 'trialing'] } }
    });

    const unitUsd = await getCachedStripeUnitAmountUsd();
    const mrr =
      unitUsd != null ? Math.round(payingSubs * unitUsd * 100) / 100 : null;

    const [profitRow] = await sequelize.query(
      `SELECT COALESCE(SUM(oc.profit), 0) AS total
       FROM order_costs oc
       INNER JOIN shops sh ON sh.id = oc.store_id
       INNER JOIN users u ON u.id = sh.user_id
       WHERE u.role = 'merchant' AND oc.status = 'complete'`,
      { type: QueryTypes.SELECT }
    );
    const totalProfitTracked = parseFloat(profitRow?.total ?? 0) || 0;

    const [syncErrRow] = await sequelize.query(
      `SELECT COUNT(DISTINCT u.id)::int AS n
       FROM users u
       INNER JOIN shops sh ON sh.user_id = u.id
       INNER JOIN pod_connections p ON p.store_id = sh.id
       WHERE u.role = 'merchant' AND p.sync_status = 'error'`,
      { type: QueryTypes.SELECT }
    );
    const merchantsWithSyncErrors = parseInt(syncErrRow?.n ?? 0, 10) || 0;

    return {
      total_merchants: totalMerchants,
      active_subscriptions: payingSubs,
      mrr,
      total_profit_tracked: totalProfitTracked,
      merchants_with_sync_errors: merchantsWithSyncErrors
    };
  }

  /**
   * Merchant rows with aggregates; optional ILIKE search and sync_errors_only.
   */
  async listMerchants({ limit = 50, offset = 0, query = '', syncErrorsOnly = false }) {
    const q = String(query || '').trim();
    const searchClause = q
      ? 'AND (u.name ILIKE :search OR u.email ILIKE :search)'
      : '';
    const syncClause = syncErrorsOnly ? 'AND COALESCE(pa.has_sync_error, false) = true' : '';

    const baseCte = `
      WITH ranked_shops AS (
        SELECT user_id,
          COALESCE(store_name, shop_domain) AS store_display,
          ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at ASC) AS rn
        FROM shops
      ),
      primary_shop AS (
        SELECT user_id, store_display FROM ranked_shops WHERE rn = 1
      ),
      prod_counts AS (
        SELECT sh.user_id, COUNT(pc.id)::int AS products_count
        FROM product_costs pc
        INNER JOIN shops sh ON sh.id = pc.store_id
        GROUP BY sh.user_id
      ),
      order_stats AS (
        SELECT sh.user_id,
          COUNT(*) FILTER (WHERE oc.status = 'complete')::int AS orders_tracked,
          COALESCE(SUM(oc.profit) FILTER (WHERE oc.status = 'complete'), 0) AS total_profit_tracked
        FROM order_costs oc
        INNER JOIN shops sh ON sh.id = oc.store_id
        GROUP BY sh.user_id
      ),
      pod_agg AS (
        SELECT sh.user_id,
          BOOL_OR(p.sync_status = 'error') AS has_sync_error,
          MAX(p.sync_error_message) FILTER (WHERE p.sync_status = 'error') AS sync_error_message,
          BOOL_OR(LOWER(TRIM(p.provider)) = 'printful' AND p.is_active) AS has_printful,
          BOOL_OR(LOWER(TRIM(p.provider)) = 'printify' AND p.is_active) AS has_printify
        FROM pod_connections p
        INNER JOIN shops sh ON sh.id = p.store_id
        GROUP BY sh.user_id
      )
    `;

    const countSql = `
      ${baseCte}
      SELECT COUNT(*)::int AS c
      FROM users u
      LEFT JOIN pod_agg pa ON pa.user_id = u.id
      WHERE u.role = 'merchant'
      ${searchClause}
      ${syncClause}
    `;

    const listSql = `
      ${baseCte}
      SELECT u.id, u.name, u.email, u.is_active, u.created_at, u.last_active_at,
        ps.store_display AS store_name,
        COALESCE(pc.products_count, 0) AS products_count,
        COALESCE(os.orders_tracked, 0) AS orders_tracked,
        COALESCE(os.total_profit_tracked, 0) AS total_profit_tracked,
        ls.status AS subscription_status,
        CASE
          WHEN COALESCE(pa.has_printful, false) AND COALESCE(pa.has_printify, false) THEN 'Both'
          WHEN COALESCE(pa.has_printful, false) THEN 'Printful'
          WHEN COALESCE(pa.has_printify, false) THEN 'Printify'
          ELSE 'None'
        END AS pod_provider,
        CASE WHEN COALESCE(pa.has_sync_error, false) THEN 'Error' ELSE 'Healthy' END AS sync_status,
        pa.sync_error_message AS sync_error_message
      FROM users u
      LEFT JOIN primary_shop ps ON ps.user_id = u.id
      LEFT JOIN prod_counts pc ON pc.user_id = u.id
      LEFT JOIN order_stats os ON os.user_id = u.id
      LEFT JOIN LATERAL (
        SELECT s.status FROM subscriptions s WHERE s.user_id = u.id ORDER BY s.created_at DESC LIMIT 1
      ) ls ON true
      LEFT JOIN pod_agg pa ON pa.user_id = u.id
      WHERE u.role = 'merchant'
      ${searchClause}
      ${syncClause}
      ORDER BY u.created_at DESC
      LIMIT :limit OFFSET :offset
    `;

    const replacements = { limit, offset };
    if (q) replacements.search = `%${q}%`;

    const countRows = await sequelize.query(countSql, {
      replacements,
      type: QueryTypes.SELECT
    });
    const count = parseInt(countRows[0]?.c ?? 0, 10) || 0;

    const rows = await sequelize.query(listSql, {
      replacements,
      type: QueryTypes.SELECT
    });

    return { count, rows };
  }

  async getMerchantById(id) {
    return await User.findOne({
      where: { id, role: 'merchant' },
      include: [
        { model: Shop, as: 'shops', attributes: { exclude: ['access_token'] } },
        { model: Subscription, as: 'subscriptions' }
      ]
    });
  }

  async logAction(adminId, action, targetType, targetId, details) {
    return await sequelize.query(
      `INSERT INTO admin_logs (id, admin_id, action, target_type, target_id, details, created_at, updated_at) 
       VALUES (gen_random_uuid(), :adminId, :action, :targetType, :targetId, :details, NOW(), NOW())`,
      {
        replacements: { adminId, action, targetType, targetId, details: JSON.stringify(details) }
      }
    );
  }

  async listAdminLogs({ limit = 50, offset = 0 }) {
    const [results] = await sequelize.query(
      `SELECT * FROM admin_logs ORDER BY created_at DESC LIMIT :limit OFFSET :offset`,
      {
        replacements: { limit, offset }
      }
    );
    return results;
  }
}

export default new AdminRepository();
