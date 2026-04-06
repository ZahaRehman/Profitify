import sequelize from '../db/index.js';
import { QueryTypes } from 'sequelize';
import { decryptIfEncrypted } from '../utils/encryption.js';

/**
 * Matches subscription eligibility used in subscription.service verifySubscriptionStatus:
 * active user flag, Stripe active/trialing, or canceled-at-period-end still in period.
 */
const SUBSCRIBED_MERCHANT_SQL = `
  (
    u.subscription_status = 'active'
    OR sub.status IN ('active', 'trialing')
    OR (sub.cancel_at_period_end = true AND sub.current_period_end IS NOT NULL AND sub.current_period_end > NOW())
  )
`;

/**
 * Distinct shop (store) IDs with at least one active POD connection and a subscribed merchant.
 * @returns {Promise<string[]>}
 */
export async function findStoreIdsForPodCron() {
  const rows = await sequelize.query(
    `
    SELECT DISTINCT sh.id AS store_id
    FROM pod_connections p
    INNER JOIN shops sh ON sh.id = p.store_id AND sh.is_active = true
    INNER JOIN users u ON u.id = sh.user_id AND u.role = 'merchant' AND u.is_active = true
    LEFT JOIN subscriptions sub ON sub.user_id = u.id
    WHERE p.is_active = true
      AND ${SUBSCRIBED_MERCHANT_SQL.replace(/\n/g, ' ')}
    `,
    { type: QueryTypes.SELECT }
  );
  return rows.map((r) => String(r.store_id));
}

/**
 * Active shops with OAuth token for merchants with an eligible subscription (nightly Shopify backfill + recalc).
 * @returns {Promise<Array<{ id: string, shop_domain: string, access_token: string, user_id: string }>>}
 */
export async function findShopsForNightlyReconciliation() {
  const rows = await sequelize.query(
    `
    SELECT DISTINCT ON (sh.id) sh.id, sh.shop_domain, sh.access_token, sh.user_id
    FROM shops sh
    INNER JOIN users u ON u.id = sh.user_id AND u.role = 'merchant' AND u.is_active = true
    LEFT JOIN subscriptions sub ON sub.user_id = u.id
    WHERE sh.is_active = true
      AND sh.access_token IS NOT NULL
      AND ${SUBSCRIBED_MERCHANT_SQL.replace(/\n/g, ' ')}
    ORDER BY sh.id
    `,
    { type: QueryTypes.SELECT }
  );
  return rows.map((r) => ({
    id: String(r.id),
    shop_domain: r.shop_domain,
    access_token: decryptIfEncrypted(r.access_token),
    user_id: String(r.user_id)
  }));
}

export default {
  findStoreIdsForPodCron,
  findShopsForNightlyReconciliation
};
