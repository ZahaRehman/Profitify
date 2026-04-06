import crypto from 'crypto';
import axios from 'axios';
import shopifyRepository from './shopify.repository.js';
import ApiError from '../../errors/api-error.js';
import logger from '../../utils/logger.js';
import {
  SHOPIFY_API_KEY,
  SHOPIFY_API_SECRET,
  SHOPIFY_SCOPES,
  SHOPIFY_REDIRECT_URI,
  SHOPIFY_API_VERSION,
  STATE_EXPIRY_MINUTES
} from './shopify.config.js';
import {
  ORDERS_QUERY,
  CUSTOMERS_QUERY,
  PRODUCTS_QUERY,
  PRODUCT_WEIGHTS_QUERY,
  VARIANT_DISPLAY_NAMES_QUERY,
  ORDER_TRANSACTION_FEES_QUERY
} from './shopify.graphql.js';
import { getShopOrThrow, normalizeShopifyError } from './shopifyErrors.js';

function mapGraphQLOrderToDto(edge) {
  const node = edge.node;
  return {
    id: node.id.split('/').pop(),
    name: node.name,
    order_number: node.name.replace('#', ''),
    created_at: node.createdAt,
    updated_at: node.updatedAt,
    cancelled_at: node.cancelledAt,
    closed_at: node.closedAt,
    confirmed: node.confirmed,
    email: node.email || null,
    phone: node.phone || null,
    note: node.note || null,
    tags: node.tags || [],
    financial_status: node.displayFinancialStatus.toLowerCase(),
    fulfillment_status: node.displayFulfillmentStatus?.toLowerCase() || 'unfulfilled',
    total_price: node.totalPriceSet.shopMoney.amount,
    subtotal_price: node.subtotalPriceSet.shopMoney.amount,
    total_shipping: node.totalShippingPriceSet.shopMoney.amount,
    total_tax: node.totalTaxSet.shopMoney.amount,
    currency: node.totalPriceSet.shopMoney.currencyCode,
    customer: node.customer ? {
      id: node.customer.id.split('/').pop(),
      first_name: node.customer.firstName,
      last_name: node.customer.lastName,
      email: node.customer.email,
      phone: node.customer.phone,
      created_at: node.customer.createdAt
    } : null,
    shipping_address: node.shippingAddress ? {
      first_name: node.shippingAddress.firstName,
      last_name: node.shippingAddress.lastName,
      address1: node.shippingAddress.address1,
      address2: node.shippingAddress.address2 || null,
      city: node.shippingAddress.city,
      province: node.shippingAddress.province,
      country: node.shippingAddress.country,
      zip: node.shippingAddress.zip,
      phone: node.shippingAddress.phone || null
    } : null,
    billing_address: node.billingAddress ? {
      first_name: node.billingAddress.firstName,
      last_name: node.billingAddress.lastName,
      address1: node.billingAddress.address1,
      address2: node.billingAddress.address2 || null,
      city: node.billingAddress.city,
      province: node.billingAddress.province,
      country: node.billingAddress.country,
      zip: node.billingAddress.zip,
      phone: node.billingAddress.phone || null
    } : null,
    line_items: node.lineItems.edges.map(li => ({
      id: li.node.id.split('/').pop(),
      title: li.node.title,
      quantity: li.node.quantity,
      variant_title: li.node.variantTitle,
      sku: li.node.sku,
      vendor: li.node.vendor,
      requires_shipping: li.node.requiresShipping,
      taxable: li.node.taxable,
      price: li.node.originalUnitPriceSet.shopMoney.amount,
      discounted_price: li.node.discountedUnitPriceSet.shopMoney.amount,
      product_id: li.node.product?.id.split('/').pop(),
      product_title: li.node.product?.title,
      variant_id: li.node.variant?.id.split('/').pop()
    })),
    fulfillments: node.fulfillments.map(f => ({
      id: f.id.split('/').pop(),
      status: f.status.toLowerCase(),
      tracking_company: f.trackingInfo?.[0]?.company,
      tracking_number: f.trackingInfo?.[0]?.number,
      tracking_url: f.trackingInfo?.[0]?.url,
      created_at: f.createdAt,
      updated_at: f.updatedAt
    }))
  };
}

function mapGraphQLCustomerToDto(edge) {
  const node = edge.node;
  return {
    id: node.id.split('/').pop(),
    first_name: node.firstName,
    last_name: node.lastName,
    email: node.email,
    phone: node.phone,
    created_at: node.createdAt
  };
}

function mapGraphQLProductToDto(edge) {
  const node = edge.node;
  return {
    id: node.id.split('/').pop(),
    title: node.title,
    body_html: node.descriptionHtml,
    vendor: node.vendor,
    product_type: node.productType,
    created_at: node.createdAt,
    updated_at: node.updatedAt,
    published_at: node.publishedAt,
    status: node.status.toLowerCase(),
    tags: node.tags,
    image: node.featuredImage ? {
      src: node.featuredImage.url,
      alt: node.featuredImage.altText
    } : null,
    variants: node.variants.edges.map(v => ({
      id: v.node.id.split('/').pop(),
      title: v.node.title,
      price: v.node.price,
      sku: v.node.sku,
      inventory_quantity: v.node.inventoryQuantity,
      available: v.node.availableForSale
    }))
  };
}

function mapGraphQLWeightToDto(node) {
  if (!node) return null;
  return {
    variant_id: node.id.split('/').pop(),
    weight: node.inventoryItem?.measurement?.weight?.value || 0,
    weight_unit: node.inventoryItem?.measurement?.weight?.unit || 'GRAMS',
    sku: node.sku,
    variant_title: node.title,
    product_id: node.product?.id.split('/').pop(),
    product_title: node.product?.title
  };
}

class ShopifyService {

  validateShopDomain(shop) {
    if (!shop) {
      throw new ApiError(400, 'Shop domain is required');
    }

    const shopPattern = /^[a-zA-Z0-9][a-zA-Z0-9-]*\.myshopify\.com$/;
    if (!shopPattern.test(shop)) {
      throw new ApiError(400, 'Invalid shop domain format. Must be *.myshopify.com');
    }

    return shop;
  }

  async generateAuthUrl(shop, userId) {
    this.validateShopDomain(shop);

    // Generate cryptographically secure random state
    const state = crypto.randomBytes(32).toString('hex');

    // Store state with expiry (10 minutes)
    const expiresAt = new Date(Date.now() + STATE_EXPIRY_MINUTES * 60 * 1000);
    await shopifyRepository.saveOAuthState(userId, state, shop, expiresAt);

    // Clean up old expired sessions
    await shopifyRepository.cleanupExpiredSessions().catch(err => {
      logger.error('Failed to cleanup expired sessions:', err);
    });

    const authUrl = `https://${shop}/admin/oauth/authorize?` +
      `client_id=${SHOPIFY_API_KEY}&` +
      `scope=${SHOPIFY_SCOPES}&` +
      `redirect_uri=${encodeURIComponent(SHOPIFY_REDIRECT_URI)}&` +
      `state=${state}`;

    return { authUrl, state };
  }

  verifyHmac(query) {
    const { hmac, ...params } = query;

    if (!hmac) {
      throw new ApiError(400, 'HMAC missing from request');
    }

    const message = new URLSearchParams(
      Object.keys(params)
        .sort()
        .reduce((acc, key) => {
          acc[key] = params[key];
          return acc;
        }, {})
    ).toString();

    // Generate HMAC
    const generatedHash = crypto
      .createHmac('sha256', SHOPIFY_API_SECRET)
      .update(message)
      .digest('hex');

    // Timing-safe comparison
    const providedHmac = Buffer.from(hmac, 'utf-8');
    const generatedHmacBuffer = Buffer.from(generatedHash, 'utf-8');

    if (
      generatedHmacBuffer.length !== providedHmac.length ||
      !crypto.timingSafeEqual(generatedHmacBuffer, providedHmac)
    ) {
      throw new ApiError(403, 'HMAC validation failed');
    }

    return true;
  }

  async verifyCallback(query) {
    const { shop, code, state } = query;

    if (!shop || !code || !state) {
      throw new ApiError(400, 'Missing required parameters (shop, code, or state)');
    }

    this.validateShopDomain(shop);

    this.verifyHmac(query);

    const oauthSession = await shopifyRepository.getOAuthState(state);

    if (!oauthSession) {
      throw new ApiError(403, 'Invalid or expired state parameter');
    }

    if (oauthSession.isExpired()) {
      await shopifyRepository.deleteOAuthState(state);
      throw new ApiError(403, 'OAuth session expired. Please try again.');
    }

    if (oauthSession.shop_domain !== shop) {
      await shopifyRepository.deleteOAuthState(state);
      throw new ApiError(403, 'Shop domain mismatch');
    }

    const userId = oauthSession.user_id;

    await shopifyRepository.deleteOAuthState(state);

    return { shop, code, userId };
  }

  async exchangeToken(shop, code) {
    const url = `https://${shop}/admin/oauth/access_token`;

    try {
      const response = await axios.post(url, {
        client_id: SHOPIFY_API_KEY,
        client_secret: SHOPIFY_API_SECRET,
        code
      });

      const { access_token, scope } = response.data;

      if (!access_token) {
        throw new ApiError(500, 'No access token received from Shopify');
      }

      return { accessToken: access_token, scopes: scope };
    } catch (error) {
      logger.error('Token exchange failed:', error.response?.data || error.message);

      if (error.response?.status === 400) {
        throw new ApiError(400, 'Invalid authorization code');
      }

      throw new ApiError(500, 'Failed to exchange authorization code for access token');
    }
  }

  async storeShopConnection(userId, shop, accessToken, scopes) {
    try {
      const shopRecord = await shopifyRepository.upsertShop(
        userId,
        shop,
        accessToken,
        scopes
      );

      logger.info(`Shop ${shop} connected for user ${userId}`);
      return shopRecord;
    } catch (error) {
      logger.error('Failed to store shop connection:', error);
      throw new ApiError(500, 'Failed to save shop connection');
    }
  }

  async makeGraphQLRequest(shop, query, variables = {}) {
    const url = `https://${shop.shop_domain}/admin/api/${SHOPIFY_API_VERSION}/graphql.json`;

    try {
      const response = await axios.post(
        url,
        {
          query,
          variables
        },
        {
          headers: {
            'X-Shopify-Access-Token': shop.access_token,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          }
        }
      );

      if (response.data.errors) {
        logger.error('GraphQL errors:', response.data.errors);
        throw new Error(JSON.stringify(response.data.errors));
      }

      return response.data.data;
    } catch (error) {
      // Improved error logging
      const errorDetails = error.response ? {
        status: error.response.status,
        statusText: error.response.statusText,
        data: error.response.data,
        headers: error.response.headers
      } : error.message;

      logger.error(`GraphQL request failed for shop ${shop.shop_domain}:`, errorDetails);
      throw error;
    }
  }

  async fetchOrders(shopId, userId, params = {}) {
    const shop = await getShopOrThrow(shopId, userId);
    const { limit = 50 } = params;

    try {
      const data = await this.makeGraphQLRequest(shop, ORDERS_QUERY, { first: limit });
      const orders = data.orders.edges.map(mapGraphQLOrderToDto);

      const variantIds = [...new Set(
        orders.flatMap(order =>
          order.line_items.map(item => item.variant_id).filter(Boolean)
        )
      )];

      if (variantIds.length > 0) {
        const weights = await this.fetchProductWeights(shopId, userId, variantIds);
        const weightMap = new Map(weights.map(w => [w.variant_id, w]));
        const { getOrderWeightTotals } = await import('../shipping/weight-converter.js');

        orders.forEach(order => {
          order.line_items.forEach(item => {
            const weightData = weightMap.get(item.variant_id);
            item.weight = weightData?.weight || 0;
            item.weight_unit = weightData?.weight_unit || 'GRAMS';
          });
          order.total_weight = getOrderWeightTotals(order.line_items);
        });
      }

      return orders;
    } catch (error) {
      logger.error(`Failed to fetch orders for shop ${shop.shop_domain}:`, error.message);
      throw normalizeShopifyError(error, 'Failed to fetch orders from Shopify');
    }
  }

  /**
   * Fetch a single order's full details directly from Shopify (REST),
   * because we don't store all fields in our DB.
   *
   * Returns: { order, transactions }
   */
  async fetchOrderDetails(shopId, userId, shopifyOrderId) {
    const shop = await getShopOrThrow(shopId, userId);
    const baseUrl = `https://${shop.shop_domain}/admin/api/${SHOPIFY_API_VERSION}`;
    const headers = {
      'X-Shopify-Access-Token': shop.access_token,
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    };

    try {
      const [orderRes, txnRes] = await Promise.all([
        axios.get(`${baseUrl}/orders/${encodeURIComponent(String(shopifyOrderId))}.json`, {
          headers,
          params: { status: 'any' }
        }),
        axios.get(`${baseUrl}/orders/${encodeURIComponent(String(shopifyOrderId))}/transactions.json`, {
          headers
        }).catch(() => ({ data: { transactions: [] } }))
      ]);

      return {
        order: orderRes.data?.order || null,
        transactions: txnRes.data?.transactions || []
      };
    } catch (error) {
      logger.error(`Failed to fetch order details for shop ${shop.shop_domain}:`, error.message);
      throw normalizeShopifyError(error, 'Failed to fetch order details from Shopify');
    }
  }

  /**
   * Fetch total transaction fees for an order from Shopify Payments (GraphQL).
   * Returns total fee amount in shop currency or null if not available / not Shopify Payments.
   * @param {object} shop - { shop_domain, access_token }
   * @param {string} shopifyOrderId - REST order id (e.g. "12594492276902")
   * @returns {Promise<number|null>}
   */
  async getOrderTransactionFeesTotal(shop, shopifyOrderId) {
    if (!shop || !shop.shop_domain || !shop.access_token || !shopifyOrderId) return null;
    const gid = `gid://shopify/Order/${shopifyOrderId}`;
    try {
      const data = await this.makeGraphQLRequest(shop, ORDER_TRANSACTION_FEES_QUERY, { id: gid });
      const order = data?.order;
      if (!order || !Array.isArray(order.transactions)) return null;
      let total = 0;
      for (const txn of order.transactions) {
        const fees = txn.fees;
        if (!Array.isArray(fees)) continue;
        for (const f of fees) {
          if (f?.amount?.amount != null) total += parseFloat(f.amount.amount);
        }
      }
      return total > 0 ? total : null;
    } catch (err) {
      logger.debug('getOrderTransactionFeesTotal failed', { shopifyOrderId, error: err.message });
      return null;
    }
  }

  async fetchCustomers(shopId, userId, params = {}) {
    const shop = await getShopOrThrow(shopId, userId);
    const { limit = 10 } = params;

    try {
      const data = await this.makeGraphQLRequest(shop, CUSTOMERS_QUERY, { first: limit });
      const customers = data.customers.edges.map(mapGraphQLCustomerToDto);
      return customers;
    } catch (error) {
      logger.error(`Failed to fetch customers for shop ${shop.shop_domain}:`, error.message);
      throw normalizeShopifyError(error, 'Failed to fetch customers from Shopify');
    }
  }

  async fetchProducts(shopId, userId, params = {}) {
    const shop = await getShopOrThrow(shopId, userId);
    const { limit = 50 } = params;

    try {
      const data = await this.makeGraphQLRequest(shop, PRODUCTS_QUERY, { first: limit });
      const products = data.products.edges.map(mapGraphQLProductToDto);
      return products;
    } catch (error) {
      logger.error(`Failed to fetch products for shop ${shop.shop_domain}:`, error.message);
      throw normalizeShopifyError(error, 'Failed to fetch products from Shopify');
    }
  }

  async getShopsByUserId(userId) {
    return await shopifyRepository.getShopsByUserId(userId);
  }

  async disconnectShop(shopId, userId) {
    const deleted = await shopifyRepository.deleteShop(shopId, userId);

    if (!deleted) {
      throw new ApiError(404, 'Shop not found');
    }

    return true;
  }

  /**
   * Fetch product weights by variant IDs
   * This queries the Products API where weight data IS available
   * Use this to get weight info for order line items
   */
  async fetchProductWeights(shopId, userId, variantIds) {
    if (!variantIds || variantIds.length === 0) return [];
    const shop = await getShopOrThrow(shopId, userId);

    try {
      const globalIds = variantIds.map(id => `gid://shopify/ProductVariant/${id}`);
      const data = await this.makeGraphQLRequest(shop, PRODUCT_WEIGHTS_QUERY, { ids: globalIds });
      return data.nodes
        .filter(node => node)
        .map(node => mapGraphQLWeightToDto(node))
        .filter(Boolean);
    } catch (error) {
      logger.error(`Failed to fetch product weights for shop ${shop.shop_domain}:`, error.message);
      throw normalizeShopifyError(error, 'Failed to fetch product weights from Shopify');
    }
  }

  /**
   * Fetch display names (product title, variant title) for variant IDs.
   * Used to enrich profit/by-product response. Batches by 250 (Shopify nodes limit).
   * @returns {Promise<Array<{ shopify_variant_id: string, product_title: string|null, variant_title: string|null }>>}
   */
  async fetchVariantDisplayNames(shopId, userId, variantIds) {
    if (!variantIds || variantIds.length === 0) return [];
    const shop = await getShopOrThrow(shopId, userId);
    const uniqueIds = [...new Set(variantIds.map(String).filter(Boolean))];
    const BATCH_SIZE = 250;
    const results = [];

    try {
      for (let i = 0; i < uniqueIds.length; i += BATCH_SIZE) {
        const batch = uniqueIds.slice(i, i + BATCH_SIZE);
        const globalIds = batch.map(id => `gid://shopify/ProductVariant/${id}`);
        const data = await this.makeGraphQLRequest(shop, VARIANT_DISPLAY_NAMES_QUERY, { ids: globalIds });
        const nodes = data.nodes || [];
        for (let j = 0; j < nodes.length; j++) {
          const node = nodes[j];
          if (!node) continue;
          const variantId = node.id ? node.id.split('/').pop() : batch[j];
          results.push({
            shopify_variant_id: variantId,
            product_title: node.product?.title ?? null,
            variant_title: node.title ?? null
          });
        }
      }
      return results;
    } catch (error) {
      logger.error(`Failed to fetch variant display names for shop ${shop.shop_domain}:`, error.message);
      throw normalizeShopifyError(error, 'Failed to fetch variant names from Shopify');
    }
  }
}

export default new ShopifyService();

