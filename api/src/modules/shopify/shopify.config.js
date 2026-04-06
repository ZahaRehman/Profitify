/**
 * Shared Shopify module configuration.
 * Env vars are loaded by server.js (dotenv); this module does not call dotenv.
 */
const SHOPIFY_API_VERSION = process.env.SHOPIFY_API_VERSION;
const SHOPIFY_API_KEY = process.env.SHOPIFY_API_KEY;
const SHOPIFY_API_SECRET = process.env.SHOPIFY_API_SECRET;
const SHOPIFY_SCOPES = process.env.SHOPIFY_SCOPES;
const SHOPIFY_REDIRECT_URI = process.env.SHOPIFY_REDIRECT_URI;
const APP_URL = process.env.APP_URL;
const STATE_EXPIRY_MINUTES = 10;
const BACKFILL_DAYS = 30;

const VALID_PLANS = ['basic', 'shopify', 'advanced', 'plus'];
const DEFAULT_PLAN = 'basic';
const DEFAULT_RECALC_DAYS = 7;
const SETTINGS_RECALC_DAYS = 90;
const MAX_RECALC_ORDERS = 5000;
const MAX_BACKFILL_ORDERS = 5000;

const PAYMENT_FEE_FIXED = 0.30;
const GATEWAY_RATE_BY_PLAN = { basic: 0.029, shopify: 0.026, advanced: 0.024, plus: 0.0215 };
const SHOPIFY_FEE_RATE_BY_PLAN = { basic: 0.02, shopify: 0.01, advanced: 0.005, plus: 0.0015 };

export {
  SHOPIFY_API_VERSION,
  SHOPIFY_API_KEY,
  SHOPIFY_API_SECRET,
  SHOPIFY_SCOPES,
  SHOPIFY_REDIRECT_URI,
  APP_URL,
  STATE_EXPIRY_MINUTES,
  BACKFILL_DAYS,
  VALID_PLANS,
  DEFAULT_PLAN,
  DEFAULT_RECALC_DAYS,
  SETTINGS_RECALC_DAYS,
  MAX_RECALC_ORDERS,
  MAX_BACKFILL_ORDERS,
  PAYMENT_FEE_FIXED,
  GATEWAY_RATE_BY_PLAN,
  SHOPIFY_FEE_RATE_BY_PLAN
};
